import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserPlus, LogIn, AlertCircle, Loader2, Sparkles, ShieldCheck } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

const cn = (...inputs) => twMerge(clsx(inputs));

const Signup = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { signup } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      return setError('Access codes do not match');
    }
    setIsLoading(true);
    setError('');
    try {
      await signup(username, password);
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed. System rejected credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center p-6 overflow-hidden font-sans">
      {/* Premium Background Image */}
      <div 
        className="absolute inset-0 z-0 scale-105 animate-pulse"
        style={{ 
          backgroundImage: 'url("/C:/Users/Jatin/.gemini/antigravity/brain/d335af89-2ae1-4030-848f-9367d0a6758e/login_abstract_background_1775487203063.png")',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          filter: 'brightness(0.35) saturate(1.2) hue-rotate(15deg)'
        }}
      />
      
      {/* Animated Overlay Gradients */}
      <div className="absolute inset-0 z-0 bg-gradient-to-br from-obsidian-950 via-transparent to-primary-900/30 opacity-90" />

      <div className="relative z-10 w-full max-w-[460px] animate-fade-in-up">
        {/* Glow behind the card */}
        <div className="absolute -inset-4 bg-primary-500/15 rounded-[40px] blur-3xl opacity-40" />
        
        <div className="glass-dark rounded-[32px] p-10 border border-white/10 shadow-2xl">
          <div className="text-center mb-10">
            <div className="w-20 h-20 bg-gradient-to-tr from-primary-500 to-indigo-600 rounded-3xl flex items-center justify-center text-white mx-auto mb-6 shadow-2xl shadow-primary-500/30 -rotate-3 hover:rotate-0 transition-transform duration-500">
              <UserPlus className="w-10 h-10" />
            </div>
            <h1 className="text-4xl font-black text-white tracking-tight mb-2 font-display">
              Create Account
            </h1>
            <p className="text-obsidian-200 font-medium">
              Sign up to manage your shop and stock
            </p>
          </div>

          {error && (
            <div className="mb-8 p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-2xl flex items-center gap-3 animate-shake">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <p className="text-sm font-semibold">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <label className="block text-[10px] font-black text-primary-400 uppercase tracking-[0.2em] ml-1">
                Username
              </label>
              <input
                type="text"
                className="w-full bg-white/5 border border-white/10 px-5 py-4 rounded-2xl focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500/50 focus:bg-white/10 transition-all outline-none text-white font-medium placeholder:text-white/20"
                placeholder="Choose unique username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
            
            <div className="space-y-2">
              <label className="block text-[10px] font-black text-primary-400 uppercase tracking-[0.2em] ml-1">
                Password
              </label>
              <input
                type="password"
                className="w-full bg-white/5 border border-white/10 px-5 py-4 rounded-2xl focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500/50 focus:bg-white/10 transition-all outline-none text-white font-medium placeholder:text-white/20"
                placeholder="Set secure password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <label className="block text-[10px] font-black text-primary-400 uppercase tracking-[0.2em] ml-1">
                Confirm Password
              </label>
              <input
                type="password"
                className="w-full bg-white/5 border border-white/10 px-5 py-4 rounded-2xl focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500/50 focus:bg-white/10 transition-all outline-none text-white font-medium placeholder:text-white/20"
                placeholder="Repeat password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full relative group mt-6 overflow-hidden rounded-2xl font-black transition-all active:scale-[0.97]"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-primary-500 to-indigo-600 group-hover:scale-105 transition-transform duration-500" />
              <div className="relative px-8 py-5 flex items-center justify-center gap-2 text-white">
                {isLoading ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  <>
                    <span className="text-lg">Sign Up</span>
                    <ShieldCheck className="w-5 h-5" />
                  </>
                )}
              </div>
            </button>
          </form>

          <div className="mt-10 pt-8 border-t border-white/5 text-center">
            <p className="text-white/40 text-sm font-medium">
              Already have an account?{' '}
              <Link to="/login" className="text-primary-400 font-bold hover:text-primary-300 transition-colors">
                Log In
              </Link>
            </p>
          </div>
        </div>
        
        {/* Footer info */}
        <p className="mt-8 text-center text-white/20 text-[10px] font-bold uppercase tracking-[0.2em]">
          Secure Signup • MY SHOP
        </p>
      </div>
    </div>
  );
};

export default Signup;
