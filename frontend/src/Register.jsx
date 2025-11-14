import React from 'react';
import { Form, Input, Button, message } from 'antd';
import styles from './styles/register.module.css'; 
import { apiCall } from './api/api.js';
import { useNavigate } from 'react-router-dom';

export default function Register() {
  const [form] = Form.useForm();
  const navigate = useNavigate();

  const onFinish = async (values) => {
    try {
      const data = await apiCall('user/auth/register', 'POST', {
        email: values.email,
        name: values.name,
        password: values.password,
      });
      message.success('Registered successfully!');
      console.log('Response:', data);
      navigate('/');
    } catch (err) {
      message.error(err.message || 'Registration failed');
    }
  };

  return (
    <div className={styles['register-container']}>
      <h2 className={styles['register-title']}>Register</h2>

      <Form form={form} layout="vertical" onFinish={onFinish}>
        <Form.Item
          label="Name"
          name="name"
          rules={[{ required: true, message: 'Please enter your name' }]}
        >
          <Input
            placeholder="Your name"
            onPressEnter={() => form.submit()}     
          />
        </Form.Item>

        <Form.Item
          label="Email"
          name="email"
          rules={[
            { required: true, message: 'Please enter your email' },
            { type: 'email', message: 'Please enter a valid email' },
          ]}
        >
          <Input
            placeholder="email@example.com"
            onPressEnter={() => form.submit()}   
          />
        </Form.Item>

        <Form.Item
          label="Password"
          name="password"
          rules={[{ required: true, message: 'Please enter your password' }]}
          hasFeedback
        >
          <Input.Password
            placeholder="Password"
            onPressEnter={() => form.submit()}   
          />
        </Form.Item>

        <Form.Item
          label="Confirm Password"
          name="confirm"
          dependencies={['password']}
          hasFeedback
          rules={[
            { required: true, message: 'Please confirm your password' },
            ({ getFieldValue }) => ({
              validator(_, value) {
                if (!value || getFieldValue('password') === value) return Promise.resolve();
                message.error('Passwords do not match');
                return Promise.reject(new Error('Passwords do not match'));
              },
            }),
          ]}
        >
          <Input.Password
            placeholder="Re-enter password"
            onPressEnter={() => form.submit()}     
          />
        </Form.Item>

        <Form.Item>
          <Button type="primary" htmlType="submit" block>
            Register
          </Button>

          <Button
            style={{ marginTop: 8 }}
            block
            onClick={() => navigate('/login')}
          >
            Back to login
          </Button>
        </Form.Item>
      </Form>
    </div>
  );
}