import React from 'react';
import { LockOutlined, UserOutlined } from '@ant-design/icons';
import { Button, Checkbox, Form, Input, Flex ,message} from 'antd';
import { apiCall } from './api/api.js';
import { useNavigate } from 'react-router-dom';
import styles from './styles/login.module.css';

export default function Login() {
  const [form] = Form.useForm();
  const navigate = useNavigate();
  const onFinish = async (values) => {
    try {
      const data = await apiCall('user/auth/login', 'POST', {
        email: values.email,
        password: values.password,
      });
      message.success('Logged in successfully!');
      const bearer = data.token?.startsWith('Bearer ')
        ? data.token
        : `Bearer ${data.token}`;

      localStorage.setItem('token', bearer);           
      localStorage.setItem('userEmail', values.email.trim());
      navigate('/');
    } catch (err) {
      message.error(err.message || 'Login failed');
    }
  };

  return (
    <div className={styles['login-container']}>
      <Button
        type="default"
        onClick={() => navigate('/')}
        className={styles.backBtn}
      >
        ← Back
      </Button>

      <h2 className={styles['login-title']}>Login</h2>

      <Form
        name="login"
        layout="vertical"
        form={form}
        initialValues={{ remember: true }}
        onFinish={onFinish}
      >
        <Form.Item
          label="Email"
          name="email"
          rules={[
            { required: false, message: 'Please input your Email!' },
            { type: 'email', message: 'Please enter a valid email' },
          ]}
        >
          <Input
            prefix={<UserOutlined />}
            placeholder="email@example.com"
            onPressEnter={() => form.submit()}  
          />
        </Form.Item>

        <Form.Item
          label="Password"
          name="password"
          rules={[{ required: false, message: 'Please input your Password!' }]}
        >
          <Input.Password
            prefix={<LockOutlined />}
            placeholder="Password"
            onPressEnter={() => form.submit()}  
          />
        </Form.Item>

        <Form.Item>
          <div className={styles['footer-row']}>
            <Form.Item name="remember" valuePropName="checked" noStyle>
              <Checkbox>Remember me</Checkbox>
            </Form.Item>
          </div>
        </Form.Item>

        <Form.Item>
          <Button block type="primary" htmlType="submit">
            Log in
          </Button>
          <span style={{ marginLeft: 8 }}>
            or{' '}
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                navigate('/register');
              }}
            >
              Register now!
            </a>
          </span>
        </Form.Item>
      </Form>
    </div>
  );
}