import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { Icon } from '../ui/Icon';

export const SecurityPin: React.FC = () => {
    const { unlockApp, settings } = useApp();
    const [pin, setPin] = useState('');
    const [error, setError] = useState(false);
    const [biometricStatus, setBiometricStatus] = useState<'idle' | 'checking' | 'failed'>('idle');

    // Auto-trigger biometrics on mount if enabled
    useEffect(() => {
        if (settings.security.biometricsEnabled) {
            handleBiometricAuth();
        }
    }, [settings.security.biometricsEnabled]);

    useEffect(() => {
        if (pin.length === 6) {
            // Small delay to show the last dot filled before unlocking/resetting
            setTimeout(() => {
                const success = unlockApp(pin);
                if (!success) {
                    setError(true);
                    setPin('');
                    setTimeout(() => setError(false), 500);
                }
            }, 100);
        }
    }, [pin]);

    const handlePress = (num: string) => {
        if (pin.length < 6) setPin(prev => prev + num);
    };

    const handleDelete = () => setPin(prev => prev.slice(0, -1));

    const handleBiometricAuth = async () => {
        if (!window.PublicKeyCredential) {
            alert("Biometria não suportada neste dispositivo.");
            return;
        }

        setBiometricStatus('checking');

        try {
            // Challenge for WebAuthn (In a real app, this comes from the server)
            const challenge = new Uint8Array(32);
            window.crypto.getRandomValues(challenge);

            // We use 'platform' authenticator (TouchID/FaceID/Windows Hello)
            const credential = await navigator.credentials.get({
                publicKey: {
                    challenge,
                    timeout: 60000,
                    userVerification: "required",
                    // Empty allowCredentials means "any credential on this device"
                    // In a real app, you'd verify against a stored Credential ID
                }
            });

            if (credential) {
                // If the OS returns a credential, it verified the user.
                // Unlock the app using the stored PIN (bypass for this demo)
                // Ideally we shouldn't expose the PIN, but just call a separate 'unlock' method.
                if (settings.security.pin) {
                    unlockApp(settings.security.pin);
                }
            }
        } catch (err) {
            console.error("Biometric auth failed", err);
            setBiometricStatus('failed');
        } finally {
            setBiometricStatus('idle');
        }
    };

    return (
        <div className="fixed inset-0 bg-slate-900 text-white z-[100] flex flex-col items-center justify-center p-8 animate-fade-in">
            <div className="mb-8 flex flex-col items-center">
                <div className="w-16 h-16 bg-slate-800 rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-black/20">
                    <Icon name="lock" size={32} />
                </div>
                <h2 className="text-xl font-bold">UniFinan Bloqueado</h2>
                <p className="text-slate-400 text-sm mt-1">Digite seu PIN de 6 dígitos</p>
            </div>

            {/* PIN Indicators */}
            <div className="flex gap-4 mb-12">
                {Array.from({ length: 6 }).map((_, i) => (
                    <div 
                        key={i} 
                        className={`w-4 h-4 rounded-full border border-slate-600 transition-all duration-200 
                        ${i < pin.length ? 'bg-primary-500 border-primary-500 scale-110' : 'bg-transparent'} 
                        ${error ? 'animate-bounce bg-red-500 border-red-500' : ''}`} 
                    />
                ))}
            </div>

            {/* Keypad */}
            <div className="grid grid-cols-3 gap-6 w-full max-w-xs mb-8">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
                    <button key={n} onClick={() => handlePress(n.toString())} className="w-20 h-20 rounded-full bg-slate-800/50 hover:bg-slate-700 active:bg-primary-600/20 text-2xl font-bold flex items-center justify-center transition-colors">
                        {n}
                    </button>
                ))}
                <div />
                <button onClick={() => handlePress('0')} className="w-20 h-20 rounded-full bg-slate-800/50 hover:bg-slate-700 active:bg-primary-600/20 text-2xl font-bold flex items-center justify-center transition-colors">0</button>
                <button onClick={handleDelete} className="w-20 h-20 rounded-full hover:bg-slate-700 text-slate-400 flex items-center justify-center transition-colors">
                    <Icon name="backspace" />
                </button>
            </div>
            
            {/* Biometrics Button */}
            {settings.security.biometricsEnabled && (
                <button 
                    onClick={handleBiometricAuth} 
                    className="mt-4 text-primary-400 flex items-center gap-2 text-sm font-bold bg-slate-800 px-6 py-3 rounded-full hover:bg-slate-700 transition-colors"
                >
                    <Icon name="fingerprint" size={20} /> 
                    {biometricStatus === 'checking' ? 'Verificando...' : 'Usar Biometria'}
                </button>
            )}
        </div>
    );
};