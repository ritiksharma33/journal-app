import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useAuthStore from '../store/authStore';

export default function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const { register, isLoading } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const result = await register(email, password, name);
    if (result.success) {
      navigate('/journals');
    } else {
      setError(result.error || 'Registration failed');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-100">
      <div className="bg-white p-8 rounded-xl shadow-journal w-full max-w-md border border-stone-200">
        <div className="text-center mb-8">
          <div className="text-5xl mb-2">📖</div>
          <h1 className="text-3xl font-serif text-ink-brown">Create Account</h1>
          <p className="text-stone-500 text-sm">Start your journaling journey</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm border border-red-200">
              {error}
            </div>
          )}
          <input
            type="text"
            placeholder="Name (optional)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-4 py-3 border border-stone-300 rounded-lg focus:ring-2 focus:ring-ink-brown/50 focus:border-ink-brown outline-none transition bg-stone-50"
          />
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 border border-stone-300 rounded-lg focus:ring-2 focus:ring-ink-brown/50 focus:border-ink-brown outline-none transition bg-stone-50"
            required
          />
          <input
            type="password"
            placeholder="Password (min 8 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 border border-stone-300 rounded-lg focus:ring-2 focus:ring-ink-brown/50 focus:border-ink-brown outline-none transition bg-stone-50"
            required
            minLength={8}
          />
          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-journal-cover text-white py-3 rounded-lg hover:bg-opacity-90 transition disabled:opacity-50 font-medium"
          >
            {isLoading ? 'Creating...' : 'Create Account'}
          </button>
        </form>
        <p className="text-center text-sm text-stone-500 mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-ink-brown hover:underline font-medium">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}