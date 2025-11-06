import React from 'react';
import { LockOutlined, UserOutlined } from '@ant-design/icons';
import { Button, Checkbox, Form, Input, Flex ,message} from 'antd';
import { apiCall } from './api/api.js';
import { useNavigate } from 'react-router-dom';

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
      console.log('Response:', data);
      navigate('/');
    } catch (err) {
      message.error(err.message || 'Login failed');
    }

  };

  return (
    <Form
      name="login"
      initialValues={{ remember: true }}
      style={{ maxWidth: 360 }}
      form={form}
      onFinish={onFinish}
    >
      <Form.Item
        name="email"
        rules={[{ required: true, message: 'Please input your Email!' }]}
      >
        <Input prefix={<UserOutlined />} placeholder="Email" />
      </Form.Item>
      <Form.Item
        name="password"
        rules={[{ required: true, message: 'Please input your Password!' }]}
      >
        <Input prefix={<LockOutlined />} type="password" placeholder="Password" />
      </Form.Item>
      <Form.Item>
        <Flex justify="space-between" align="center">
          <Form.Item name="remember" valuePropName="checked" noStyle>
            <Checkbox>Remember me</Checkbox>
          </Form.Item>
          <a href="">Forgot password</a>
        </Flex>
      </Form.Item>

      <Form.Item>
        <Button block type="primary" htmlType="submit">
          Log in
        </Button>
        or <a href="/register">Register now!</a>
      </Form.Item>
    </Form>
  );
}
