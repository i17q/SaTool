// Google OAuth
export const handleGoogleLogin = () => {
    // Redirect to Google OAuth endpoint
    window.location.href = `${import.meta.env.VITE_API_URL}/api/auth/google`;
};

// Telegram Login Widget
export const initTelegramLogin = (callback: (user: any) => void) => {
    // @ts-ignore
    window.TelegramLoginWidget = {
        onAuth: (user: any) => {
            callback(user);
        }
    };
    
    const script = document.createElement('script');
    script.src = 'https://telegram.org/js/telegram-widget.js?22';
    script.setAttribute('data-telegram-login', import.meta.env.VITE_TELEGRAM_BOT_USERNAME);
    script.setAttribute('data-size', 'large');
    script.setAttribute('data-radius', '8');
    script.setAttribute('data-request-access', 'write');
    script.setAttribute('data-onauth', 'TelegramLoginWidget.onAuth');
    script.async = true;
    
    return script;
};