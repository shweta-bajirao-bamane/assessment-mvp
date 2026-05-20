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
import { fetchActivePrograms } from "../../../adminSlices/programSlice";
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
  programPackages,
  programPkgLoading,
  programFileLists,
  programPreviewUrls,
  watchedPrograms,
  onProgramChange,
  onFileChange,
  onRemoveRow,
  onAdd,
}) => {
  const paymentType   = Form.useWatch(["programs", index, "payment_type"], form);
  const amount        = Form.useWatch(["programs", index, "amount"],        form);

  const rowData     = watchedPrograms[index] || {};
  const pkgs        = programPackages[index]   || [];
  const pkgsLoading = programPkgLoading[index] || false;
  const selectedPkg = pkgs.find((p) => p.id === rowData.package);
  const maxAmount   = selectedPkg
    ? Number(selectedPkg.amount ?? selectedPkg.price ?? selectedPkg.total_amount ?? 0)
    : 0;
  const previewUrl  = programPreviewUrls[index] || null;
  const fileList    = programFileLists[index]   || [];

  return (
    <Card
      style={{ marginBottom: 16, borderRadius: 8, border: "1px solid #e8e8e8" }}
      styles={{ body: { padding: "12px 16px 8px" } }}
      title={
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontWeight: 600, fontSize: 14, color: "#1677ff" }}>
            {index === 0 ? "Program 1" : `Program ${index + 1}`}
          </span>
          <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
            {index === 0 && !isView && !isEdit && (
              <span
                onClick={onAdd}
                style={{ color: "#1677ff", cursor: "pointer", fontSize: 13, fontWeight: 500 }}
              >
                + Add Program
              </span>
            )}
            {fields.length > 1 && !isView && !isEdit && (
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
            label="Program"
            rules={isView ? [] : [{ required: true, message: "Please select program" }]}
          >
            <Select
              placeholder="Select program"
              loading={programsLoading}
              disabled={isView || (isEdit && index === 0)}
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
            label="Counselling Service"
            rules={isView ? [] : [{ required: true, message: "Please select service" }]}
          >
            <Select
              placeholder="Select counselling service"
              loading={pkgsLoading}
              disabled={isView || (isEdit && index === 0)}
              allowClear
            >
              {pkgs.map((p) => (
                <Option key={p.id} value={p.id}>{p.name}</Option>
              ))}
            </Select>
          </Form.Item>
        </Col>

        {/* 3. Class / STD */}
        <Col xs={24} sm={12}>
          <Form.Item
            {...field}
            name={[field.name, "study_class"]}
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

        {/* 4. Preferred Counselling Mode */}
        <Col xs={24} sm={12}>
          <Form.Item
            {...field}
            name={[field.name, "preferred_counselling_mode"]}
            label="Preferred Counselling Mode"
            rules={isView ? [] : [{ required: true, message: "Please select mode" }]}
          >
            <Select placeholder="Select mode" disabled={isView}>
              <Option value="online">Online</Option>
              <Option value="offline">Offline</Option>
            </Select>
          </Form.Item>
        </Col>

        {/* 5. Fees Paid */}
        <Col xs={24} sm={12}>
          <Form.Item
            {...field}
            name={[field.name, "amount"]}
            label={
              <span>
                {maxAmount ? `Fees Paid (max ₹${maxAmount})` : "Fees Paid"}
                {isEdit && index === 0 && (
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
                        const num = Number(value);
                        if (value === undefined || value === null || value === "") return Promise.resolve();
                        if (isNaN(num))        return Promise.reject("Amount must be a valid number");
                        if (num < 0)           return Promise.reject("Amount cannot be negative");
                        if (num !== 0 && num % 100 !== 0)
                          return Promise.reject("Amount must be ₹0 or multiples of ₹100");
                        if (maxAmount && num > maxAmount)
                          return Promise.reject(`Amount cannot exceed ₹${maxAmount}`);
                        return Promise.resolve();
                      },
                    },
                  ]
            }
          >
            <Input
              type="number"
              min={0}
              placeholder="Enter amount"
              disabled={isView || (isEdit && index === 0)}
            />
          </Form.Item>
        </Col>

        {/* ── Payment block — only when amount > 0 ── */}
        {Number(amount) > 0 && (
          <>
            {/* 6. Payment Type */}
            <Col xs={24} sm={12}>
              <Form.Item
                {...field}
                name={[field.name, "payment_type"]}
                label="Payment Type"
                rules={isView ? [] : [{ required: true, message: "Please select payment type" }]}
              >
                <Select
                  placeholder="Select payment type"
                  disabled={isView}
                  onChange={(val) => {
                    const progs = form.getFieldValue("programs") || [];
                    progs[index] = {
                      ...progs[index],
                      payment_type: val,
                      method: val === "online" ? "upi" : "cash",
                      transaction_id: val === "offline" ? "" : progs[index]?.transaction_id,
                    };
                    form.setFieldsValue({ programs: [...progs] });
                  }}
                >
                  <Option value="online">Online</Option>
                  <Option value="offline">Offline</Option>
                </Select>
              </Form.Item>
            </Col>

            {/* 7. Payment Method */}
            <Col xs={24} sm={12}>
              <Form.Item
                {...field}
                name={[field.name, "method"]}
                label="Payment Method"
                rules={isView ? [] : [{ required: true, message: "Please select method" }]}
              >
                <Select placeholder="Select payment method" disabled={isView || !paymentType}>
                  {paymentType === "online"  && <Option value="upi">UPI</Option>}
                  {paymentType === "offline" && <Option value="cash">Cash</Option>}
                </Select>
              </Form.Item>
            </Col>

            {/* 8. Transaction ID — UPI only */}
            {paymentType === "online" && (
              <Col xs={24} sm={12}>
                <Form.Item
                  {...field}
                  name={[field.name, "transaction_id"]}
                  label="Transaction ID"
                >
                  <Input placeholder="Enter transaction ID" disabled={isView} />
                </Form.Item>
              </Col>
            )}

            {/* 9. Upload Receipt */}
            <Col xs={24}>
              <Form.Item label="Upload Receipt">
                <Upload
                  beforeUpload={() => false}
                  maxCount={1}
                  fileList={fileList}
                  onChange={onFileChange}
                  onRemove={() => onFileChange({ fileList: [] })}
                  accept="image/*,application/pdf"
                  disabled={isView}
                >
                  <Button icon={<UploadOutlined />} disabled={isView} block>
                    {fileList.length ? "Change Receipt" : "Upload Receipt"}
                  </Button>
                </Upload>
              </Form.Item>
             </Col>
          </>
        )}

      </Row>
    </Card>
  );
};

const AddUserModal = ({ open, onClose, user, mode }) => {
  const [form] = Form.useForm();
  const dispatch = useDispatch();

  // Top-level watched fields for live preview
  const watchedFirstName = Form.useWatch("first_name", form);
  const watchedLastName  = Form.useWatch("last_name",  form);
  const watchedEmail     = Form.useWatch("email",      form);
  const watchedPhone     = Form.useWatch("phone",      form);
  const watchedPrograms  = Form.useWatch("programs",   form) || [];

  // Per-row state maps
  const [programPackages,    setProgramPackages]    = useState({});
  const [programPkgLoading,  setProgramPkgLoading]  = useState({});
  const [programFileLists,   setProgramFileLists]   = useState({});
  const [programPreviewUrls, setProgramPreviewUrls] = useState({});

  const lastFetchIdx = useRef(null);

  // Redux
  const { activeList: programs = [], loading: programsLoading } = useSelector((s) => s.programs);
  const { list: reduxPackages = [] }                             = useSelector((s) => s.packages);
  const { loading }                                              = useSelector((s) => s.users);

  const modalMode = mode ?? (user ? "edit" : "add");
  const isView    = modalMode === "view";
  const isEdit    = modalMode === "edit";

  // ── Fetch packages for a row ─────────────────────────────────────────────
  const loadPackagesForIndex = (idx, programId) => {
    lastFetchIdx.current = idx;
    setProgramPkgLoading((prev) => ({ ...prev, [idx]: true }));
    dispatch(fetchPackagesByProgram(programId)).finally(() => {
      setProgramPkgLoading((prev) => ({ ...prev, [idx]: false }));
    });
  };

  // Sync Redux package list → last-fetched slot
  useEffect(() => {
    if (lastFetchIdx.current !== null) {
      setProgramPackages((prev) => ({
        ...prev,
        [lastFetchIdx.current]: reduxPackages,
      }));
    }
  }, [reduxPackages]);

  // Fetch programs on open
  useEffect(() => {
    if (open) dispatch(fetchActivePrograms());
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
      setProgramFileLists({});
      setProgramPreviewUrls({});
      setProgramPackages({});
      lastFetchIdx.current = null;
      return;
    }

    if (user) {
      // ── Edit / View mode ────────────────────────────────────────────────
      const paymentData = {
        amount:         user.amount         || user.profile?.amount         || 0,
        payment_type:   user.payment_type   || user.profile?.payment_type   || "",
        method:         user.method         || user.profile?.method         || "",
        transaction_id: user.transaction_id || user.profile?.transaction_id || "",
        proof_file:     user.proof_file     || user.profile?.proof_file     || "",
      };

      // Build programs array from existing user data
      const existingProgram = {
        program:                    user.program_id                  || undefined,
        package:                    user.package_id                  || undefined,
        study_class:                user.study_class                 || undefined,
        preferred_counselling_mode: user.preferred_counselling_mode  || "online",
        amount:                     paymentData.amount,
        payment_type:               paymentData.payment_type,
        method:                     paymentData.method,
        transaction_id:             paymentData.transaction_id,
      };

      form.setFieldsValue({
        first_name: extractName(user.first_name),
        last_name:  user.last_name || "",
        email:      user.email     || "",
        phone:      user.phone     || "",
        programs:   [existingProgram],
      });

      // Load packages for slot 0
      if (user.program_id) loadPackagesForIndex(0, user.program_id);

      // Set receipt preview for slot 0
      if (paymentData.proof_file) {
        setProgramPreviewUrls({ 0: paymentData.proof_file });
        setProgramFileLists({
          0: [{ uid: "-1", name: "receipt.jpg", status: "done", url: paymentData.proof_file }],
        });
      }
    } else {
      // ── Add mode ─────────────────────────────────────────────────────────
      form.resetFields();
      form.setFieldsValue({ programs: [{ preferred_counselling_mode: "online" }] });
      setProgramFileLists({});
      setProgramPreviewUrls({});
      setProgramPackages({});
      lastFetchIdx.current = null;
    }
  }, [open, user]); // eslint-disable-line

  // ── Handlers ─────────────────────────────────────────────────────────────

  const handleProgramChangeForIndex = (idx, programId) => {
    const progs = form.getFieldValue("programs") || [];
    progs[idx] = { ...progs[idx], package: undefined };
    form.setFieldsValue({ programs: [...progs] });
    loadPackagesForIndex(idx, programId);
  };

  const handleFileChange = (idx, { fileList: newList }) => {
    setProgramFileLists((prev) => ({ ...prev, [idx]: newList }));
    if (newList.length > 0 && newList[0].originFileObj) {
      setProgramPreviewUrls((prev) => ({
        ...prev,
        [idx]: URL.createObjectURL(newList[0].originFileObj),
      }));
    } else {
      setProgramPreviewUrls((prev) => ({ ...prev, [idx]: null }));
    }
  };

  const handleRemoveRow = (idx, removeFn, fieldName) => {
    removeFn(fieldName);
    setProgramPackages    ((prev) => { const n = { ...prev }; delete n[idx]; return n; });
    setProgramFileLists   ((prev) => { const n = { ...prev }; delete n[idx]; return n; });
    setProgramPreviewUrls ((prev) => { const n = { ...prev }; delete n[idx]; return n; });
    setProgramPkgLoading  ((prev) => { const n = { ...prev }; delete n[idx]; return n; });
  };

  // ── Submit ────────────────────────────────────────────────────────────────
  const handleSubmit = (values) => {
    const formData = new FormData();

    formData.append("first_name", values.first_name.trim());
    formData.append("last_name",  values.last_name.trim());
    formData.append("email",      values.email);
    formData.append("phone",      values.phone);

    // Programs as JSON array
    const programsPayload = (values.programs || []).map((p) => ({
      program:                    p.program,
      package:                    p.package,
      study_class:                p.study_class,
      preferred_counselling_mode: p.preferred_counselling_mode,
      amount:                     p.amount,
      payment_type:               p.payment_type   || "",
      method:                     p.method         || "",
      transaction_id:             p.transaction_id || "",
    }));
    formData.append("programs", JSON.stringify(programsPayload));

    // Attach receipt files per index
    (values.programs || []).forEach((_, idx) => {
      const fl = programFileLists[idx];
      if (fl?.[0]?.originFileObj) {
        formData.append(`proof_file_${idx}`, fl[0].originFileObj);
      }
    });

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
      style={{ maxWidth: 1100 }}
    >
      <div style={{ maxHeight: "80vh", overflowY: "auto", paddingRight: 8 }}>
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
                    <Input disabled={isView} placeholder="Enter email address" />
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
                        programPackages={programPackages}
                        programPkgLoading={programPkgLoading}
                        programFileLists={programFileLists}
                        programPreviewUrls={programPreviewUrls}
                        watchedPrograms={watchedPrograms}
                        onProgramChange={(programId) => handleProgramChangeForIndex(index, programId)}
                        onFileChange={(info) => handleFileChange(index, info)}
                        onRemoveRow={(idx, fieldName) => handleRemoveRow(idx, remove, fieldName)}
                        onAdd={() => add({ preferred_counselling_mode: "online" })}
                      />
                    ))}
                  </>
                )}
              </Form.List>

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
                      const pkgs     = programPackages[idx] || [];
                      const progName = programs.find((p) => p.id === prog?.program)?.name;
                      const pkgName  = pkgs.find((p) => p.id === prog?.package)?.name;
                      const preview  = programPreviewUrls[idx];

                      return (
                        <div key={idx}>
                          <Divider
                            orientation="left"
                            plain
                            style={{ fontSize: 13, color: "#888", margin: "10px 0" }}
                          >
                            {idx === 0 ? "Program 1" : `Program ${idx + 1}`}
                          </Divider>
                          <p><b>Program:</b>  {progName                        || "-"}</p>
                          <p><b>Service:</b>  {pkgName                         || "-"}</p>
                          <p><b>Class:</b>    {prog?.study_class                || "-"}</p>
                          <p><b>Mode:</b>     {prog?.preferred_counselling_mode || "-"}</p>
                          <p><b>Amount:</b>   ₹{prog?.amount                   || "0"}</p>
                          {Number(prog?.amount) > 0 && (
                            <>
                              <p><b>Payment Type:</b>   {prog?.payment_type   || "-"}</p>
                              <p><b>Payment Method:</b> {prog?.method         || "-"}</p>
                              {prog?.transaction_id && (
                                <p><b>Transaction ID:</b> {prog.transaction_id}</p>
                              )}
                            </>
                          )}
                          <p><b>Payment Receipt:</b></p>
                          {preview ? (
                            <Image
                              src={preview}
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
                        </div>
                      );
                    })}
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