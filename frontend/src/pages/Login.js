import { supabase } from '../supabaseClient';
import { motion } from 'framer-motion';

export default function Login() {
  const handleLogin = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin + '/dashboard'
      }
    });

    if (error) {
      console.error('Error logging in:', error.message);
      alert('Login failed: ' + error.message);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] text-white">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass p-12 rounded-2xl border border-white/10 text-center max-w-md w-full"
      >
        <h1 className="text-4xl font-bold mb-6">🌍 AI Disaster Monitor</h1>
        <p className="text-gray-300 mb-8">Sign in to access real-time risk analysis and global monitoring.</p>
        
        <button
          onClick={handleLogin}
          className="w-full py-4 px-6 bg-red-500 hover:bg-red-600 rounded-xl font-bold transition-all flex items-center justify-center gap-3 shadow-lg shadow-red-500/20"
        >
          <svg className="w-6 h-6" viewBox="0 0 24 24">
            <path fill="currentColor" d="M21.35,11.1H12.18V13.83H18.69C18.36,17.64 15.19,19.27 12.19,19.27C9.03,19.27 6.59,17.38 6.59,12C6.59,6.61 9.03,4.72 12.19,4.72C13.84,4.72 15.33,5.29 16.5,6.33L18.5,4.33C16.83,2.83 14.67,2 12.19,2C6.58,2 2,6.58 2,12.19C2,17.81 6.58,22.38 12.19,22.38C17.43,22.38 22.38,18.62 22.38,12.19C22.38,11.83 22.35,11.47 21.35,11.1Z" />
          </svg>
          Continue with Google
        </button>
      </motion.div>
    </div>
  );
}
