import React from "react";
import {
    Modal,
    Form,
    Input,
    DatePicker,
    TimePicker,
    Select,
    Radio,
    message,
    Row,
    Col,    
} from "antd";

const AddEventModal = ({ open, onCancel }) => {
    const [form] = Form.useForm();

    const eventType = Form.useWatch("eventType", form); // 👈 watch radio

    const handleSubmit = () => {
        form.validateFields()
            .then((values) => {
                console.log("Event Data:", values);
                message.success("Event Created Successfully");
                form.resetFields();
                onCancel();
            })
            .catch(() => {});
    };

    return (
        <Modal
            title="Add Event"
            open={open}
            onCancel={onCancel}
            onOk={handleSubmit}
            okText="Create Event"
            centered
        >
            <Form layout="vertical" form={form}>
                
                {/* EVENT NAME */}
                <Form.Item
                    label="Event Name"
                    name="eventName"
                    rules={[{ required: true, message: "Enter event name" }]}
                >
                    <Input placeholder="Enter event name" />
                </Form.Item>

                {/* EVENT TYPE */}
                <Form.Item
                    label="Event Type"
                    name="eventType"
                    rules={[{ required: true, message: "Select event type" }]}
                >
                    <Radio.Group>
                        <Radio value="webinar">Webinar</Radio>
                        <Radio value="seminar">Seminar</Radio>
                    </Radio.Group>
                </Form.Item>

                {/* CONDITIONAL FIELD */}
                {eventType === "webinar" && (
                    <Form.Item
                        label="Webinar Link"
                        name="link"
                        rules={[{ required: true, message: "Enter webinar link" }]}
                    >
                        <Input placeholder="Enter meeting link" />
                    </Form.Item>
                )}

                {eventType === "seminar" && (
                    <Form.Item
                        label="Venue / Address"
                        name="venue"
                        rules={[{ required: true, message: "Enter venue" }]}
                    >
                        <Input placeholder="Enter venue/address" />
                    </Form.Item>
                )}

              {/* DATE + TIME IN SAME ROW */}
<Row gutter={12}>
    <Col span={12}>
        <Form.Item
            label="Date"
            name="date"
            rules={[{ required: true, message: "Select date" }]}
        >
            <DatePicker style={{ width: "100%" }} />
        </Form.Item>
    </Col>

    <Col span={12}>
        <Form.Item
            label="Time"
            name="time"
            rules={[{ required: true, message: "Select time" }]}
        >
            <TimePicker style={{ width: "100%" }} format="hh:mm A" />
        </Form.Item>
    </Col>
</Row>

                {/* CONCERNED PERSON */}
                {/* CONCERNED PERSON + EMAIL IN SAME ROW */}
<Row gutter={12}>
    <Col xs={24} md={12}>
        <Form.Item
            label="Concerned Person / Organizer"
            name="person"
            rules={[{ required: true, message: "Enter person name" }]}
        >
            <Input placeholder="Enter name" />
        </Form.Item>
    </Col>

    <Col xs={24} md={12}>
        <Form.Item
            label="Concerned Person's Email"
            name="email"
            rules={[
                { required: true, message: "Enter email" },
                { type: "email", message: "Enter valid email" },
            ]}
        >
            <Input placeholder="Enter email" />
        </Form.Item>
    </Col>
</Row>

                {/* PAID / FREE */}
                <Form.Item
                    label="Session Type"
                    name="sessionType"
                    rules={[{ required: true }]}
                >
                    <Select
                        placeholder="Select type"
                        options={[
                            { label: "Free", value: "free" },
                            { label: "Paid", value: "paid" },
                        ]}
                    />
                </Form.Item>

              
            </Form>
        </Modal>
    );
};

export default AddEventModal;