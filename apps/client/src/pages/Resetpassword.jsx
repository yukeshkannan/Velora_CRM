import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import AuthShell from '../components/AuthShell';

const ResetPassword = () => {
    const location = useLocation();
    const navigate = useNavigate();
    
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        if (location.state?.email) {
            setEmail(location.state.email);
        }
    }, [location.state]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (newPassword !== confirmPassword) {
            toast.error("Passwords don't match");
            return;
        }

        setIsLoading(true);
        try {
            await axios.post('/api/auth/reset-password', {
                email,
                otp,
                newPassword,
                confirmPassword
            });
            toast.success('Password reset successfully! Please login.');
            void navigate('/login');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to reset password');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <AuthShell
            title="Set new password"
            subtitle="Enter the code sent to your email and your new password."
            headerMarginClass="mb-4"
        >
                    <form onSubmit={handleSubmit} className="space-y-3">
                         {/* Email Field */}
                        <div>
                            <label htmlFor="reset-email" className="text-[11px] font-semibold text-slate-700 mb-1 block">Account Email</label>
                            <input 
                                id="reset-email"
                                type="email" 
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 transition-all font-medium text-slate-900 placeholder:text-slate-400 text-xs sm:text-sm shadow-2xs"
                                placeholder="name@company.com"
                            />
                        </div>

                        {/* OTP */}
                        <div>
                            <label htmlFor="reset-otp" className="text-[11px] font-semibold text-slate-700 mb-1 block">Verification Code (OTP)</label>
                            <input 
                                id="reset-otp"
                                type="text" 
                                value={otp}
                                onChange={(e) => setOtp(e.target.value)}
                                required
                                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 transition-all font-medium text-slate-900 placeholder:text-slate-400 text-xs sm:text-sm shadow-2xs tracking-widest"
                                placeholder="Enter 6-digit code"
                            />
                        </div>

                        {/* New Password */}
                        <div>
                            <label htmlFor="reset-new-password" className="text-[11px] font-semibold text-slate-700 mb-1 block">New Password</label>
                            <div className="relative">
                                <input 
                                    id="reset-new-password"
                                    type={showNewPassword ? "text" : "password"} 
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    required
                                    className="w-full pl-3.5 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 transition-all font-medium text-slate-900 placeholder:text-slate-400 text-xs sm:text-sm shadow-2xs"
                                    placeholder="At least 8 characters"
                                />
                                <button 
                                    type="button"
                                    onClick={() => setShowNewPassword(!showNewPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                                >
                                    {showNewPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                </button>
                            </div>
                        </div>

                        {/* Confirm Password */}
                        <div>
                            <label htmlFor="reset-confirm-password" className="text-[11px] font-semibold text-slate-700 mb-1 block">Confirm New Password</label>
                            <div className="relative">
                                <input 
                                    id="reset-confirm-password"
                                    type={showConfirmPassword ? "text" : "password"} 
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    required
                                    className="w-full pl-3.5 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 transition-all font-medium text-slate-900 placeholder:text-slate-400 text-xs sm:text-sm shadow-2xs"
                                    placeholder="Re-enter new password"
                                />
                                <button 
                                    type="button"
                                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                                >
                                    {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                </button>
                            </div>
                        </div>
                        
                        <div className="pt-1.5">
                            <button 
                                type="submit" 
                                disabled={isLoading}
                                className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs sm:text-sm rounded-lg transition-all shadow-sm hover:shadow flex items-center justify-center gap-2 cursor-pointer"
                            >
                                {isLoading ? 'Updating password...' : 'Update password'}
                                {!isLoading && <ArrowRight className="w-3.5 h-3.5" />}
                            </button>
                        </div>
                    </form>
        </AuthShell>
    );
};

export default ResetPassword;

