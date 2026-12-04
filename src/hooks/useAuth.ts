import {useEffect, useState} from 'react';
import {api, demoMode} from '@/lib/api';
import {demoAdmin} from '@/lib/demo';
import type {Admin} from '@/lib/types';

/** Owns session bootstrap and login/logout behavior for the admin portal. */
export function useAuth() {
    const [admin, setAdmin] = useState<Admin | null>(demoMode ? demoAdmin : null);
    const [authReady, setAuthReady] = useState(demoMode);
    const [loginBusy, setLoginBusy] = useState(false);
    const [loginError, setLoginError] = useState('');
    const [apiConnected, setApiConnected] = useState<boolean | null>(null);

    useEffect(() => {
        if (demoMode) {
            setAuthReady(true);
            return;
        }

        let active = true;
        api.me()
            .then((profile) => {
                if (!active) return;
                setAdmin(profile);
                setApiConnected(true);
            })
            .catch(() => {
                if (!active) return;
                setAdmin(null);
                setApiConnected(false);
            })
            .finally(() => {
                if (active) setAuthReady(true);
            });

        return () => {
            active = false;
        };
    }, []);

    async function login(email: string, password: string) {
        setLoginBusy(true);
        setLoginError('');
        try {
            const profile = await api.login(email, password);
            setAdmin(profile);
            setApiConnected(true);
        } catch (cause) {
            setLoginError(cause instanceof Error ? cause.message : 'Sign in failed');
        } finally {
            setLoginBusy(false);
        }
    }

    async function logout() {
        if (!demoMode) await api.logout().catch(() => undefined);
        setAdmin(null);
    }

    return {
        admin,
        setAdmin,
        authReady,
        loginBusy,
        loginError,
        login,
        logout,
        apiConnected,
        setApiConnected,
    };
}
