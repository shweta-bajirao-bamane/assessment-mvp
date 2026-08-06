import React, { useEffect, useRef, useState } from "react";
import {
  Modal,
  Form,
  Input,
  Button,
  Row,
  Col,
  Select,
  message,
  Upload,
  Empty,
  Card,
  Divider,
  Image,
  Tooltip,
} from "antd";
import { UploadOutlined, EyeOutlined, DeleteOutlined, InfoCircleOutlined } from "@ant-design/icons";
import { useDispatch, useSelector } from "react-redux";
import {
  addUser,
  updateUser,
  fetchStudents,
} from "../../../adminSlices/userSlice";
import { fetchProgramsExcludeHandholding } from "../../../adminSlices/programSlice";
import { fetchPackagesByProgram } from "../../../adminSlices/packageSlice";

const { Option } = Select;

const CLASS_OPTIONS = [
  "8", "9", "10", "11", "12",
  "Engineering", "Medical", "Law", "Design",
  "Commerce", "Arts", "BBA", "UG", "PG", "Others",
];

const ProgramCard = ({
  field,
  index,
  fields,
  form,
  programs,
  programsLoading,
  isView,
  isEdit,
  existingCount,
  programPackages,
  programPkgLoading,
  watchedPrograms,
  onProgramChange,
  onRemoveRow,
  onAdd,
}) => {
  const rowData = watchedPrograms[index] || {};
  const pkgs = programPackages[index] || [];
  const pkgsLoading = programPkgLoading[index] || false;

  // Existing (already-saved) program rows stay locked in edit mode — only
  // a newly added row (index >= existingCount) can be filled in / changed.
  const isLockedRow = isEdit && index < existingCount;

  return (
    <Card
      style={{ marginBottom: 16, borderRadius: 8, border: "1px solid #e8e8e8" }}
      styles={{ body: { padding: "12px 16px 8px" } }}
      title={
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 600, fontSize: 14, color: "#1677ff" }}>
            {index === 0 ? "Program 1" : `Program ${index + 1}`}
            {isLockedRow && (
              <Tooltip title="Program and counselling service cannot be changed in edit mode, please delete the user and recreate if you want to change program">
                <InfoCircleOutlined style={{ color: "#1890ff", cursor: "pointer" }} />
              </Tooltip>
            )}
          </span>
          <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
            {index === 0 && !isView && (
              <span
                onClick={onAdd}
                style={{ color: "#1677ff", cursor: "pointer", fontSize: 13, fontWeight: 500 }}
              >
                + Add Program
              </span>
            )}
            {fields.length > 1 && !isView && !isLockedRow && (
              <DeleteOutlined
                onClick={() => onRemoveRow(index, field.name)}
                style={{ color: "red", cursor: "pointer", fontSize: 14 }}
              />
            )}
          </div>
        </div>
      }
    >
      <Row gutter={[16, 0]}>

        {/* 1. Program */}
        <Col xs={24} sm={12}>
          <Form.Item
            {...field}
            name={[field.name, "program"]}
            label={
              <span>Program</span>
            }
            rules={isView ? [] : [{ required: true, message: "Please select program" }]}
          >
            <Select
              placeholder="Select program"
              loading={programsLoading}
              disabled={isView || isLockedRow}
              onChange={onProgramChange}
              allowClear
            >
              {programs.map((p) => (
                <Option key={p.id} value={p.id}>{p.name}</Option>
              ))}
            </Select>
          </Form.Item>
        </Col>

        {/* 2. Counselling Service */}
        <Col xs={24} sm={12}>
          <Form.Item
            {...field}
            name={[field.name, "package"]}
            label={
              <span>Counselling Service</span>
            }
            rules={isView ? [] : [{ required: true, message: "Please select service" }]}
          >
            <Select
              placeholder="Select counselling service"
              loading={pkgsLoading}
              disabled={isView || isLockedRow}
              allowClear
            >
              {/* {pkgs.map((p) => (
                <Option key={p.id} value={p.id}>{p.name}</Option>
              ))} */}
              {pkgs.map((p) => {
                const selectedPackages = (watchedPrograms || [])
                  .map((item) => item?.package)
                  .filter(Boolean);

                const isSelectedElsewhere =
                  selectedPackages.includes(p.id) &&
                  rowData?.package !== p.id;

                return (
                  <Option
                    key={p.id}
                    value={p.id}
                    disabled={isSelectedElsewhere}
                  >
                    {p.name}
                    {isSelectedElsewhere ? " " : ""}
                  </Option>
                );
              })}
            </Select>
          </Form.Item>
        </Col>

      </Row>
    </Card>
  );
};

const AddUserModal = ({ open, onClose, user, mode }) => {
  const [form] = Form.useForm();
  const dispatch = useDispatch();

  // Top-level watched fields for live preview
  const watchedFirstName = Form.useWatch("first_name", form);
  const watchedLastName = Form.useWatch("last_name", form);
  const watchedEmail = Form.useWatch("email", form);
  const watchedPhone = Form.useWatch("phone", form);
  const watchedPrograms = Form.useWatch("programs", form) || [];
  const watchedStudyClass = Form.useWatch("study_class", form);
  const watchedPreferredMode = Form.useWatch("preferred_counselling_mode", form);
  const watchedAmount = Form.useWatch("amount", form);
  const watchedPaymentType = Form.useWatch("payment_type", form);
  const watchedMethod = Form.useWatch("method", form);
  const watchedTransactionId = Form.useWatch("transaction_id", form);

  // Per-row state maps
  const [programPackages, setProgramPackages] = useState({});
  const [programPkgLoading, setProgramPkgLoading] = useState({});
  const [commonFileList, setCommonFileList] = useState([]);
  const [commonPreviewUrl, setCommonPreviewUrl] = useState(null);
  // Number of program rows that already existed when the user was loaded for
  // editing — those stay locked; any row added afterward can be filled in.
  const [existingCount, setExistingCount] = useState(0);

  const lastFetchIdx = useRef(null);

  // Redux
  const { excludeHandholdingList: programs = [], loading: programsLoading } = useSelector((s) => s.programs);
  const { list: reduxPackages = [] } = useSelector((s) => s.packages);
  const { loading } = useSelector((s) => s.users);

  const modalMode = mode ?? (user ? "edit" : "add");
  const isView = modalMode === "view";
  const isEdit = modalMode === "edit";

  // ── Fetch packages for a row ─────────────────────────────────────────────
  const loadPackagesForIndex = (idx, programId) => {
    setProgramPkgLoading((prev) => ({ ...prev, [idx]: true }));
    dispatch(fetchPackagesByProgram(programId))
      .unwrap()
      .then((packages) => {
        setProgramPackages((prev) => ({
          ...prev,
          [idx]: packages,
        }));
      })
      .catch(() => {
        setProgramPackages((prev) => ({
          ...prev,
          [idx]: [],
        }));
      })
      .finally(() => {
        setProgramPkgLoading((prev) => ({ ...prev, [idx]: false }));
      });
  };

  // Fetch programs on open
  useEffect(() => {
    if (open) {
      dispatch(fetchProgramsExcludeHandholding());
    }
  }, [open, dispatch]);

  // Helper: strip "PE26 - " prefix from name
  const extractName = (fullName) => {
    if (!fullName) return "";
    if (fullName.includes(" - ")) {
      const parts = fullName.split(" - ");
      return parts[parts.length - 1].trim();
    }
    return fullName.trim();
  };

  // Reset / prefill on open
  useEffect(() => {
    if (!open) {
      form.resetFields();
      setCommonFileList([]);
      setCommonPreviewUrl(null);
      setProgramPackages({});
      setExistingCount(0);
      lastFetchIdx.current = null;
      return;
    }

    if (user) {
      // ── Edit / View mode ────────────────────────────────────────────────
      const paymentData = {
        amount: user.amount || user.profile?.amount || 0,
        payment_type: user.payment_type || user.profile?.payment_type || "",
        method: user.method || user.profile?.method || "",
        transaction_id: user.transaction_id || user.profile?.transaction_id || "",
        proof_file: user.proof_file || user.profile?.proof_file || "",
        price: user.price || user.profile?.price || 0,
      };

      const mappedPrograms =
        Array.isArray(user.programs) && user.programs.length > 0
          ? user.programs.map((item) => ({
            program: item.program_id || item.program || undefined,
            package: item.package?.id || item.package_id || item.package || undefined,
          }))
          : [{
            program: user.program_id || undefined,
            package: user.package_id || undefined,
          }];

      form.setFieldsValue({
        first_name: extractName(user.first_name),
        last_name: user.last_name || "",
        email: user.email || "",
        phone: user.phone || "",
        study_class: user.study_class || undefined,
        // preferred_counselling_mode: user.preferred_counselling_mode || "online",
        preferred_counselling_mode:
          user.preferred_counselling_mode?.trim()
            ? user.preferred_counselling_mode.trim()
            : undefined,
        amount: paymentData.amount,
        payment_type: paymentData.payment_type,
        method: paymentData.method,
        transaction_id: paymentData.transaction_id,
        programs: mappedPrograms,
      });

      // Lock the rows that already existed on this user — any row added
      // after this (index >= existingCount) stays editable.
      setExistingCount(mappedPrograms.length);

      // Load packages for each program slot
      mappedPrograms.forEach((row, idx) => {
        if (row.program) loadPackagesForIndex(idx, row.program);
      });

      // Set shared receipt preview
      if (paymentData.proof_file) {
        setCommonPreviewUrl(paymentData.proof_file);
        setCommonFileList([
          { uid: "-1", name: "receipt.jpg", status: "done", url: paymentData.proof_file },
        ]);
      }
    } else {
      // ── Add mode ─────────────────────────────────────────────────────────
      form.resetFields();
      form.setFieldsValue({ programs: [{}], preferred_counselling_mode: "online" });
      setCommonFileList([]);
      setCommonPreviewUrl(null);
      setProgramPackages({});
      setExistingCount(0);
      lastFetchIdx.current = null;
    }
  }, [open, user]); // eslint-disable-line

  // ── Handlers ─────────────────────────────────────────────────────────────

  const handleProgramChangeForIndex = (idx, programId) => {
    const progs = form.getFieldValue("programs") || [];
    progs[idx] = { ...progs[idx], package: undefined };

    const selectedProgram = programs.find((p) => p.id === programId);
    const shouldDefaultOnline = selectedProgram?.name?.toLowerCase() === "engineering";

    const nextValues = { programs: [...progs] };
    if (shouldDefaultOnline) {
      const currentPaymentType = form.getFieldValue("payment_type");
      if (!currentPaymentType) {
        nextValues.payment_type = "online";
        if (!form.getFieldValue("method")) {
          nextValues.method = "upi";
        }
      }
    }

    form.setFieldsValue(nextValues);
    loadPackagesForIndex(idx, programId);
  };

  const handleFileChange = ({ fileList: newList }) => {
    setCommonFileList(newList);
    if (newList.length > 0 && newList[0].originFileObj) {
      setCommonPreviewUrl(URL.createObjectURL(newList[0].originFileObj));
    } else if (newList.length > 0 && newList[0].url) {
      setCommonPreviewUrl(newList[0].url);
    } else {
      setCommonPreviewUrl(null);
    }
  };

  const handleRemoveRow = (idx, removeFn, fieldName) => {
    removeFn(fieldName);
    setProgramPackages((prev) => { const n = { ...prev }; delete n[idx]; return n; });
    setProgramPkgLoading((prev) => { const n = { ...prev }; delete n[idx]; return n; });
  };

  // ── Submit ────────────────────────────────────────────────────────────────
  const handleSubmit = (values) => {
    const formData = new FormData();

    formData.append("first_name", values.first_name.trim());
    formData.append("last_name", values.last_name.trim());
    formData.append("email", values.email);
    formData.append("phone", values.phone);

    // Append repeated flat program/package fields instead of a JSON array
    (values.programs || []).forEach((p) => {
      if (p.program) {
        formData.append("program", p.program);
      }
      if (p.package) {
        formData.append("package", p.package);
      }
    });

    formData.append("study_class", values.study_class);
    formData.append("preferred_counselling_mode", values.preferred_counselling_mode);
    formData.append("amount", values.amount);
    formData.append("payment_type", values.payment_type || "");
    formData.append("method", values.method || "");
    formData.append("transaction_id", values.transaction_id || "");

    // Attach shared receipt file
    if (commonFileList?.[0]?.originFileObj) {
      formData.append("proof_file", commonFileList[0].originFileObj);
    }

    const action = isEdit
      ? updateUser({ id: user.id, payload: formData })
      : addUser(formData);

    dispatch(action)
      .unwrap()
      .then(() => {
        message.success(isEdit ? "User updated successfully" : "User added successfully");
        dispatch(fetchStudents());
        onClose();
      })
      .catch((error) => {
        if (error.errors) {
          message.error(Object.values(error.errors).flat().join(", "));
        } else if (error.message) {
          message.error(error.message);
        } else {
          message.error("Operation failed");
        }
      });
  };


  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      centered
      // destroyOnClose
      title={isEdit ? "Edit User" : isView ? "View User" : "Add User"}
      width="100%"
      style={{ width: "100%", maxWidth: 1100, overflowX: "hidden" }}
      bodyStyle={{ padding: 0, overflowX: "hidden" }}
    >
      <div style={{ maxHeight: "80vh", overflowY: "auto", overflowX: "hidden", paddingRight: 8, minWidth: 0 }}>
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Row gutter={[24, 0]}>

            {/* ══════════════ LEFT COLUMN ══════════════ */}
            <Col xs={24} lg={14}>

              {/* Personal details */}
              <Row gutter={16}>
                <Col xs={24} md={12}>
                  <Form.Item
                    name="first_name" label="First Name"
                    rules={isView ? [] : [
                      { required: true, message: "This field is required" },
                      { min: 2, message: "Must be at least 2 characters" },
                      { pattern: /^[A-Za-z\s]+$/, message: "Only letters are allowed" },
                    ]}
                  >
                    <Input disabled={isView} placeholder="Enter first name" />
                  </Form.Item>
                </Col>

                <Col xs={24} md={12}>
                  <Form.Item
                    name="last_name" label="Last Name"
                    rules={isView ? [] : [
                      { required: true, message: "This field is required" },
                      { min: 2, message: "Must be at least 2 characters" },
                      { pattern: /^[A-Za-z\s]+$/, message: "Only letters are allowed" },
                    ]}
                  >
                    <Input disabled={isView} placeholder="Enter last name" />
                  </Form.Item>
                </Col>

                <Col xs={24} md={12}>
                  <Form.Item
                    name="email" label="Email"
                    rules={isView ? [] : [
                      { required: true, message: "Email is required" },
                      { type: "email", message: "Enter a valid email address" },
                    ]}
                  >
                    <Input disabled={isView || isEdit} placeholder="Enter email address" />
                  </Form.Item>
                </Col>

                <Col xs={24} md={12}>
                  <Form.Item
                    name="phone" label="Mobile Number (WhatsApp)"
                    rules={isView ? [] : [
                      { required: true, message: "Mobile number is required" },
                      { pattern: /^[0-9]{10}$/, message: "Mobile number must be 10 digits" },
                    ]}
                  >
                    <Input disabled={isView} placeholder="Enter 10-digit mobile number" maxLength={10} />
                  </Form.Item>
                </Col>
              </Row>

              <Divider style={{ margin: "4px 0 12px" }} />

              {/* Program cards */}
              <Form.List name="programs">
                {(fields, { add, remove }) => (
                  <>
                    {fields.map((field, index) => (
                      <ProgramCard
                        key={field.key}
                        field={field}
                        index={index}
                        fields={fields}
                        form={form}
                        programs={programs}
                        programsLoading={programsLoading}
                        isView={isView}
                        isEdit={isEdit}
                        existingCount={existingCount}
                        programPackages={programPackages}
                        programPkgLoading={programPkgLoading}
                        watchedPrograms={watchedPrograms}
                        onProgramChange={(programId) => handleProgramChangeForIndex(index, programId)}
                        onRemoveRow={(idx, fieldName) => handleRemoveRow(idx, remove, fieldName)}
                        onAdd={() => add({})}
                      />
                    ))}
                  </>
                )}
              </Form.List>

              <Divider style={{ margin: "12px 0 12px" }}></Divider>
              <Row gutter={[16, 0]}>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="study_class"
                    label="Class / STD"
                    rules={isView ? [] : [{ required: true, message: "Please select class" }]}
                  >
                    <Select placeholder="Select class / standard" disabled={isView}>
                      {CLASS_OPTIONS.map((c) => (
                        <Option key={c} value={c}>{c}</Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>

                <Col xs={24} sm={12}>
                  <Form.Item
                    name="preferred_counselling_mode"
                    label="Preferred Counselling Mode"
                    rules={isView ? [] : [{ required: true, message: "Please select mode" }]}
                  >
                    <Select placeholder="Select mode" disabled={isView}>
                      <Option value="online">Online</Option>
                      <Option value="offline">Offline</Option>
                    </Select>
                  </Form.Item>
                </Col>

                <Col xs={24} sm={12}>
                  <Form.Item
                    name="amount"
                    label={
                      <span>
                        Fees Paid
                        {isEdit && (
                          <Tooltip title="To update paid amount, use the Payments module">
                            <InfoCircleOutlined style={{ color: "#1890ff", cursor: "pointer", marginLeft: 6 }} />
                          </Tooltip>
                        )}
                      </span>
                    }
                    rules={
                      isView
                        ? []
                        : [
                          { required: true, message: "Please enter the amount paid" },
                          {
                            validator: (_, value) => {
                              const numericValue = Number(value);

                              if (
                                value === undefined ||
                                value === null ||
                                value === ""
                              ) {
                                return Promise.resolve();
                              }

                              if (isNaN(numericValue)) {
                                return Promise.reject("Amount must be a valid number");
                              }

                              if (numericValue < 0) {
                                return Promise.reject("Amount cannot be negative");
                              }

                              if (numericValue !== 0 && numericValue % 100 !== 0) {
                                return Promise.reject("Amount must be ₹0 or multiples of ₹100");
                              }

                              // Total price of all selected packages
                              const totalPackageAmount = watchedPrograms.reduce((sum, prog, idx) => {
                                const pkgs = programPackages[idx] || [];
                                const price =
                                  pkgs.find((p) => p.id === prog?.package)?.price || 0;

                                return sum + Number(price);
                              }, 0);

                              // First program
                              const firstProgram = watchedPrograms?.[0];

                              const isFirstProgramEngineering =
                                programs.find((p) => p.id === firstProgram?.program)?.name ===
                                "Engineering";

                              // Engineering package price only
                              const firstProgramPackages = programPackages[0] || [];

                              const engineeringPrice =
                                firstProgramPackages.find(
                                  (p) => p.id === firstProgram?.package
                                )?.price || 0;

                              // Engineering validation
                              if (isFirstProgramEngineering) {
                                if (numericValue < engineeringPrice) {
                                  return Promise.reject(
                                    `Minimum payment for Engineering is ₹${engineeringPrice}`
                                  );
                                }

                                if (numericValue > totalPackageAmount) {
                                  return Promise.reject(
                                    `Fees Paid cannot exceed total package price of ₹${totalPackageAmount}`
                                  );
                                }

                                return Promise.resolve();
                              }

                              // Other programs
                              if (numericValue > totalPackageAmount) {
                                return Promise.reject(
                                  `Fees Paid cannot exceed total package price of ₹${totalPackageAmount}`
                                );
                              }

                              return Promise.resolve();
                            },
                          }
                        ]
                    }
                  >
                    <Input
                      type="text"
                      placeholder="Enter amount"
                      disabled={isView || isEdit}
                    />
                  </Form.Item>
                </Col>

                <Col xs={24} sm={12}>
                  <Form.Item
                    name="payment_type"
                    label="Payment Type"
                    rules={isView ? [] : [{
                      validator: (_, value) => {
                        if (Number(watchedAmount) > 0 && !value) {
                          return Promise.reject("Please select payment type");
                        }
                        return Promise.resolve();
                      },
                    }]}
                  >
                    <Select
                      placeholder="Select payment type"
                      disabled={isView}
                      onChange={(val) => {
                        form.setFieldsValue({
                          method: val === "online" ? "upi" : "cash",
                          transaction_id: val === "offline" ? "" : form.getFieldValue("transaction_id"),
                        });
                      }}
                    >
                      <Option value="online">Online</Option>
                      <Option value="offline">Offline</Option>
                    </Select>
                  </Form.Item>
                </Col>

                <Col xs={24} sm={12}>
                  <Form.Item
                    name="method"
                    label="Payment Method"
                    rules={isView ? [] : [{
                      validator: (_, value) => {
                        if (Number(watchedAmount) > 0 && !value) {
                          return Promise.reject("Please select method");
                        }
                        return Promise.resolve();
                      },
                    }]}
                  >
                    <Select placeholder="Select payment method" disabled={isView || !watchedPaymentType}>
                      {watchedPaymentType === "online" && <Option value="upi">UPI</Option>}
                      {watchedPaymentType === "offline" && <Option value="cash">Cash</Option>}
                    </Select>
                  </Form.Item>
                </Col>

                {watchedPaymentType === "online" && (
                  <Col xs={24} sm={12}>
                    <Form.Item
                      name="transaction_id"
                      label="Transaction ID"
                      rules={[
                        {
                          required: true,
                          message: "Please enter transaction ID",
                        },
                      ]}
                    >
                      <Input placeholder="Enter transaction ID" disabled={isView} />
                    </Form.Item>
                  </Col>
                )}

                <Col xs={24}>
                  <Form.Item label="Upload Receipt">
                    <Upload
                      beforeUpload={() => false}
                      maxCount={1}
                      fileList={commonFileList}
                      onChange={handleFileChange}
                      onRemove={() => handleFileChange({ fileList: [] })}
                      accept="image/*,application/pdf"
                      disabled={isView}
                    >
                      <Button icon={<UploadOutlined />} disabled={isView} block>
                        {commonFileList.length ? "Change Receipt" : "Upload Receipt"}
                      </Button>
                    </Upload>
                  </Form.Item>
                </Col>
              </Row>

              {!isView && (
                <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16 }}>
                  <Button type="primary" htmlType="submit" loading={loading} style={{ width: 140 }}>
                    {isEdit ? "Update User" : "Add User"}
                  </Button>
                </div>
              )}
            </Col>

            {/* ══════════════ RIGHT PREVIEW ══════════════ */}
            <Col xs={24} lg={10}>
              <Card
                title="Live Preview"
                style={{ position: "sticky", top: 0 }}
                styles={{ body: { padding: 16 } }}
              >
                {!watchedFirstName ? (
                  <Empty description="Fill the form to see preview" />
                ) : (
                  <>
                    <p><b>Name:</b>   {watchedFirstName} {watchedLastName}</p>
                    <p><b>Email:</b>  {watchedEmail}</p>
                    <p><b>Mobile:</b> {watchedPhone}</p>

                    {watchedPrograms.map((prog, idx) => {
                      const pkgs = programPackages[idx] || [];
                      const progName = programs.find((p) => p.id === prog?.program)?.name;
                      const pkgName = pkgs.find((p) => p.id === prog?.package)?.name;
                      const pkgPrice = pkgs.find((p) => p.id === prog?.package)?.price;

                      return (
                        <div key={idx}>
                          <Divider
                            orientation="left"
                            plain
                            style={{ fontSize: 13, color: "#888", margin: "10px 0" }}
                          >
                            {idx === 0 ? "Program 1" : `Program ${idx + 1}`}
                          </Divider>
                          <p><b>Program:</b>  {progName || "-"}</p>
                          <p><b>Service:</b>  {pkgName || "-"}</p>
                          <p><b>Price:</b> ₹{pkgPrice || "0"}</p>
                        </div>
                      );
                    })}

                    <Divider
                      orientation="left"
                      plain
                      style={{ fontSize: 13, color: "#888", margin: "10px 0" }}
                    >

                    </Divider>
                    <p><b>Class:</b> {watchedStudyClass || "-"}</p>
                    <p><b>Mode:</b> {watchedPreferredMode || "-"}</p>
                    <p>
                      <b>Amount:</b> ₹{watchedAmount || "0"} / ₹{
                        watchedPrograms.reduce((sum, prog, idx) => {
                          const pkgs = programPackages[idx] || [];
                          const price = pkgs.find((p) => p.id === prog?.package)?.price || 0;
                          return sum + Number(price);
                        }, 0)
                      }
                    </p>
                    {Number(watchedAmount) > 0 && (
                      <>
                        <p><b>Payment Type:</b>   {watchedPaymentType || "-"}</p>
                        <p><b>Payment Method:</b> {watchedMethod || "-"}</p>
                        {watchedTransactionId && (
                          <p><b>Transaction ID:</b> {watchedTransactionId}</p>
                        )}
                      </>
                    )}
                    <p><b>Payment Receipt:</b></p>
                    {commonPreviewUrl ? (
                      <Image
                        src={commonPreviewUrl}
                        style={{
                          width: "100%",
                          maxHeight: 160,
                          borderRadius: 6,
                          objectFit: "contain",
                          marginTop: 4,
                          border: "1px solid #d9d9d9",
                        }}
                        preview={{ mask: <EyeOutlined /> }}
                      />
                    ) : (
                      <Empty description="No receipt uploaded" imageStyle={{ height: 40 }} />
                    )}
                  </>
                )}
              </Card>
            </Col>

          </Row>
        </Form>
      </div>
    </Modal>
  );
};

export default AddUserModal;