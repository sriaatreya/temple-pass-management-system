import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function Login() {
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const images = [
    '/img/temple.png',
    '/img/temple1.jpg',
    '/img/temple3.jpg',
    '/img/temple4.jpg',
  ];

  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % images.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!/^[0-9]{10}$/.test(mobile)) {
      toast.error('Enter valid 10-digit mobile number');
      return;
    }

    if (!password) {
      toast.error('Password is required');
      return;
    }

    setLoading(true);
    const t = toast.loading('Checking credentials...');

    try {
      await login(mobile, password);
      toast.dismiss(t);
      toast.success('Welcome back!');
      navigate('/');
    } catch (err: any) {
      toast.dismiss(t);
      const message = err.response?.data?.message || 'Mobile number not registered or password incorrect';
      toast.error(message);
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen flex">
      {/* LEFT - Image Slider */}
      <div className="hidden lg:flex w-1/2 relative overflow-hidden bg-gradient-to-br from-orange-600 to-red-700">
        {images.map((img, i) => (
          <img
            key={i}
            src={img}
            alt="temple"
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${
              i === current ? 'opacity-100' : 'opacity-0'
            }`}
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
          />
        ))}
        {/* Overlay gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <div className="absolute bottom-8 left-8 right-8 text-white">
          <h2 className="text-3xl font-bold mb-2">Temple Pass Management</h2>
          <p className="text-white/80">Duty Pass | Vehicle Pass | Children Tag</p>
        </div>
      </div>

      {/* RIGHT - Login Form */}
      <div className="flex-1 flex items-center justify-center p-6 bg-gray-50">
        <form className="w-full max-w-md space-y-6" onSubmit={handleLogin}>
          {/* Logo */}
          <div className="text-center">
            <img src="/img/logo.png" alt="logo" className="h-16 mx-auto mb-4"
              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
            <h2 className="text-2xl font-bold text-gray-900">Pass Management System Portal</h2>
            <p className="text-sm text-orange-600 font-medium mt-1">Aatreya</p>
          </div>

          {/* Mobile */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Mobile Number</label>
            <div className="flex border border-gray-300 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-blue-500">
              <span className="bg-gray-100 text-gray-600 px-3 py-2.5 text-sm border-r">+91</span>
              <input
                type="tel"
                maxLength={10}
                value={mobile}
                onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter Phone Number"
                className="flex-1 px-3 py-2.5 outline-none text-sm"
                required
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <div className="flex border border-gray-300 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-blue-500">
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                placeholder="Enter your Password"
                onChange={(e) => setPassword(e.target.value)}
                className="flex-1 px-3 py-2.5 outline-none text-sm"
                required
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="px-3 text-gray-500 hover:text-gray-700"
              >
                {showPass ? (
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                )}
              </button>
            </div>
          </div>

          <div className="text-right">
            <a href="#" className="text-sm text-blue-600 hover:text-blue-700">Forgot Password?</a>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-orange-500 to-red-600 text-white py-3 rounded-lg font-medium hover:from-orange-600 hover:to-red-700 disabled:opacity-50 transition-all text-sm"
          >
            {loading ? 'Please wait...' : 'Continue \u2192'}
          </button>

          <div className="text-center text-xs text-gray-400 mt-8">
            Aatreya &copy; {new Date().getFullYear()} All rights reserved
          </div>
        </form>
      </div>
    </div>
  );
}
