import Link from 'next/link';
import { Button } from '../ui/button';
import { Globe, Languages, Check, Headset, Ear, PenSquare, Moon, Sun, Laptop, Menu, LogIn, UserPlus, User as UserIcon } from 'lucide-react';
import ContactUs from './contact-us';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuPortal,
} from "@/components/ui/dropdown-menu"
import { cn } from '@/lib/utils';
import { useAnimation } from '../app/animation-provider';
import React, { useEffect, useState } from 'react';
import { useReadingMode } from './reading-mode-provider';
import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { LogoutButton } from './logout-button';
import { AUTH_TOKEN_COOKIE } from '@/lib/constants';

interface LanguageSwitcherProps {
  currentLang: 'az' | 'en';
  setLang: (lang: 'az' | 'en') => void;
  translations: any;
}

const languages = [
    { code: 'az', name: 'AZ', flag: '🇦🇿' },
    { code: 'en', name: 'EN', flag: '🇬🇧' },
] as const;

const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({ currentLang, setLang, translations }) => {
  const { triggerAnimation } = useAnimation();
  
  const handleLanguageChange = (e: Event, langCode: 'az' | 'en') => {
      e.preventDefault();
      triggerAnimation({
          icon: Languages,
          onAnimationEnd: () => setLang(langCode)
      });
  }

  return (
      <DropdownMenuSub>
        <DropdownMenuSubTrigger>
            <Languages className="mr-2 h-4 w-4" />
            <span>{translations.change_language}</span>
        </DropdownMenuSubTrigger>
        <DropdownMenuPortal>
            <DropdownMenuSubContent>
                {languages.map((lang) => (
                    <DropdownMenuItem key={lang.code} onSelect={(e) => handleLanguageChange(e, lang.code)}>
                        <span className={cn("flex w-full items-center justify-between", currentLang === lang.code && "font-bold")}>
                            <span>{lang.flag} {lang.name === 'AZ' ? 'Azərbaycanca' : 'English'}</span>
                            {currentLang === lang.code && <Check className="h-4 w-4" />}
                        </span>
                    </DropdownMenuItem>
                ))}
            </DropdownMenuSubContent>
        </DropdownMenuPortal>
    </DropdownMenuSub>
  );
};

const ReadingModeToggle = ({ translations }: { translations: any }) => {
    const { isReadingMode, toggleReadingMode } = useReadingMode();
    const { triggerAnimation } = useAnimation();

    const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
        e.preventDefault();
        triggerAnimation({
            icon: Ear,
            onAnimationEnd: toggleReadingMode
        });
    }

    return (
        <DropdownMenuItem onSelect={(e) => e.preventDefault()} onClick={handleClick} className={cn(isReadingMode && 'bg-accent')}>
             <Ear className="mr-2 h-4 w-4" />
             <span>{translations.reading_mode}</span>
        </DropdownMenuItem>
    )
}

function ThemeToggle({ translations }: { translations: any }) {
  const { setTheme } = useTheme();
  const { triggerAnimation } = useAnimation();

  const handleThemeChange = (newTheme: string) => {
    let Icon;
    
    if (newTheme === 'light') {
        Icon = Sun;
    } else if (newTheme === 'dark') {
        Icon = Moon;
    } else { // 'system'
        Icon = Laptop;
    }
    
    triggerAnimation({
        icon: Icon,
        onAnimationEnd: () => setTheme(newTheme)
    });
  };

  return (
    <DropdownMenuSub>
        <DropdownMenuSubTrigger>
            <Sun className="mr-2 h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute mr-2 h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
             <span>{translations.toggle_theme}</span>
        </DropdownMenuSubTrigger>
        <DropdownMenuPortal>
            <DropdownMenuSubContent>
                <DropdownMenuItem onClick={() => handleThemeChange('light')}>
                  <Sun className="mr-2 h-4 w-4" />
                  <span>{translations.light}</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleThemeChange('dark')}>
                  <Moon className="mr-2 h-4 w-4" />
                  <span>{translations.dark}</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleThemeChange('system')}>
                  <Laptop className="mr-2 h-4 w-4" />
                  <span>{translations.system}</span>
                </DropdownMenuItem>
            </DropdownMenuSubContent>
        </DropdownMenuPortal>
    </DropdownMenuSub>
  );
}

interface AppHeaderProps {
    isAdmin?: boolean;
    lang?: 'az' | 'en';
    setLang?: (lang: 'az' | 'en') => void;
}

const AppHeader = ({ isAdmin = false, lang, setLang }: AppHeaderProps) => {
  const router = useRouter();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkAuthStatus = () => {
      // Check for cookie existence and user_id in localStorage
      const token = document.cookie.split('; ').find(row => row.startsWith(`${AUTH_TOKEN_COOKIE}=`));
      const userId = localStorage.getItem('user_id');
      setIsLoggedIn(!!token && !!userId);
      setIsLoading(false);
    };

    checkAuthStatus();

    // Re-check on window focus to catch changes from other tabs
    window.addEventListener('focus', checkAuthStatus);
    // Listen for custom auth change events (e.g., from logout)
    window.addEventListener('auth-change', checkAuthStatus);

    return () => {
      window.removeEventListener('focus', checkAuthStatus);
      window.removeEventListener('auth-change', checkAuthStatus);
    };
  }, []);
    
    const t = (lang: 'az' | 'en' = 'az') => ({
      az: {
        change_language: 'Dili dəyişdir',
        contact_us: 'Bizimlə əlaqə',
        communication_aid: 'Ünsiyyət köməkçisi',
        reading_mode: 'Oxuma rejimi',
        toggle_theme: 'Tema seçimi',
        light: 'İşıqlı',
        dark: 'Tünd',
        system: 'Sistem',
        login: 'Giriş',
        signup: 'Qeydiyyat',
        profile: 'Profil',
        my_account: 'Hesabım',
        coupons: 'Kuponlar',
        logout: 'Çıxış',
      },
      en: {
        change_language: 'Change language',
        contact_us: 'Contact Us',
        communication_aid: 'Communication Aid',
        reading_mode: 'Reading Mode',
        toggle_theme: 'Toggle theme',
        light: 'Light',
        dark: 'Dark',
        system: 'System',
        login: 'Log In',
        signup: 'Sign Up',
        profile: 'Profile',
        my_account: 'My Account',
        coupons: 'Coupons',
        logout: 'Logout',
      },
    }[lang]);
    
  const translations = t(lang);

  const renderAuthSection = () => {
    if (isLoading) {
        return <div className="h-10 w-48" />; // Placeholder to prevent layout shift
    }

    if (isLoggedIn) {
        return (
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost">
                        <UserIcon className="mr-2" />
                        {translations.profile}
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => router.push('/profile')}>
                        {translations.my_account}
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => router.push('/profile?tab=coupons')}>
                        {translations.coupons}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <LogoutButton isDropdownItem={true} />
                </DropdownMenuContent>
            </DropdownMenu>
        );
    }

    return (
        <div className="flex items-center gap-2">
            <Button asChild>
                <Link href="/register">
                    <UserPlus className="mr-2" />
                    {translations.signup}
                </Link>
            </Button>
            <Button variant="ghost" asChild>
                <Link href="/login">
                    <LogIn className="mr-2" />
                    {translations.login}
                </Link>
            </Button>
        </div>
    );
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur-sm">
      <div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-6">
        <Link href={isAdmin ? "/admin" : "/home"} className="flex items-center gap-2">
          <Globe className="h-8 w-8 text-primary" />
          <div>
            <span className="text-lg font-bold">Turism Helper</span>
            <p className="text-xs text-muted-foreground -mt-1">by Hacktivities</p>
          </div>
        </Link>
        <nav className="flex items-center gap-4">
          {!isAdmin && (
            <div className="hidden md:flex items-center gap-2">
                {renderAuthSection()}
            </div>
          )}
             <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="icon">
                        <Menu className="h-5 w-5" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                     {lang && setLang && <LanguageSwitcher currentLang={lang} setLang={setLang} translations={translations} />}
                     {lang && <ContactUs lang={lang} translations={{...translations}} />}
                     <DropdownMenuItem onSelect={() => router.push('/communication-aid')}>
                        <PenSquare className="mr-2 h-4 w-4" />
                        <span>{translations.communication_aid}</span>
                     </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <ReadingModeToggle translations={translations} />
                    <ThemeToggle translations={translations} />
                     {!isAdmin && (
                        <div className="md:hidden">
                            <DropdownMenuSeparator />
                             {isLoading ? null : isLoggedIn ? (
                                <>
                                    <DropdownMenuItem onSelect={() => router.push('/profile')}>
                                        {translations.my_account}
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onSelect={() => router.push('/profile?tab=coupons')}>
                                        {translations.coupons}
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <LogoutButton isDropdownItem={true} />
                                </>
                            ) : (
                                <>
                                    <DropdownMenuItem onSelect={() => router.push('/register')}>
                                        <UserPlus className="mr-2" />
                                        {translations.signup}
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onSelect={() => router.push('/login')}>
                                        <LogIn className="mr-2" />
                                        {translations.login}
                                    </DropdownMenuItem>
                                </>
                            )}
                        </div>
                    )}
                </DropdownMenuContent>
             </DropdownMenu>
        </nav>
      </div>
    </header>
  );
};

export default AppHeader;
