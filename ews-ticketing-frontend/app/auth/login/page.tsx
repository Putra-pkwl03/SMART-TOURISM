import LoginHero from '@/app/components/auth/LoginHero';
import LoginForm from '@/app/components/auth/LoginForm';

export default function LoginPage() {
    return (
        <main
            className="relative flex min-h-screen w-full flex-col justify-between overflow-hidden lg:flex-row"
            style={{
                backgroundColor: '#102a36',
                backgroundImage: 'repeating-linear-gradient(135deg, transparent 0 48px, rgba(255, 255, 255, 0.025) 49px 50px), linear-gradient(125deg, #102337 0%, #075747 48%, #126d70 76%, #173b58 100%)',
            }}
        >

            {/* Komponen Hero & Form */}
            <LoginHero />
            <LoginForm />
        </main>
    );
}