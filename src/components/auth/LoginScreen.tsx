import type {FormEvent} from 'react';
import {ArrowRight, HeartPulse, ShieldCheck} from 'lucide-react';

export function LoginScreen({onSubmit, busy, error}: { onSubmit: (event: FormEvent<HTMLFormElement>) => void; busy: boolean; error: string; }) {
    return <main className="login-shell">
        <div className="login-brand"><span className="brand-mark"><HeartPulse size={22}/></span><span
            className="brand-name">doctor<span>tracker</span></span><span className="brand-tag">ADMIN</span></div>
        <section className="login-card"><span className="eyebrow"><span className="eyebrow-line"/> YOUR PRACTICE, IN GOOD HANDS</span><h1>Welcome
            back</h1><p className="login-subtitle">Sign in to your workspace to continue.</p>
            <form onSubmit={onSubmit}><label>Email address<input name="email" type="email" placeholder="you@yourclinic.com" autoComplete="username"
                                                                 required/></label><label>Password<span className="password-wrap"><input
                name="password" type="password" placeholder="Enter your password" autoComplete="current-password" required minLength={8}/><button
                type="button" className="forgot-link"
                onClick={() => window.alert('Ask your workspace administrator to reset your password.')}>Forgot?</button></span></label>{error &&
				<p className="form-error" role="alert">{error}</p>}
                <button className="primary-button login-button" disabled={busy} aria-busy={busy}>{busy ? 'Signing in…' : 'Sign in'}<ArrowRight
                    size={17}/></button>
            </form>
            <div className="login-foot"><ShieldCheck size={15}/> Sign-in protected by your workspace session</div>
        </section>
        <div className="login-bottom">© {new Date().getFullYear()} DoctorTracker <span>·</span> <a href="#privacy">Privacy</a> <span>·</span> <a
            href="#support">Support</a></div>
        <div className="login-art login-art-one"/>
        <div className="login-art login-art-two"/>
    </main>;
}
