import { useState, useEffect, useRef } from 'react';
import { 
  Share2, 
  Facebook, 
  Twitter, 
  Instagram, 
  Linkedin, 
  Github, 
  Youtube, 
  MessageCircle, 
  Link as LinkIcon,
  X,
  Move
} from 'lucide-react';

interface ShareButtonProps {
  url?: string;
  title?: string;
  description?: string;
}

export default function ShareButton({ 
  url = window.location.href,
  title = 'SaTool - منصة الأمن السيبراني',
  description = 'انضم إلى SaTool وتعلم الأمن السيبراني والاختراق الأخلاقي'
}: ShareButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState(() => {
    const saved = localStorage.getItem('shareButtonPosition');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return { x: window.innerWidth - 130, y: window.innerHeight - 180 };
      }
    }
    return { x: window.innerWidth - 130, y: window.innerHeight - 180 };
  });
  // keep the button on screen (rotation, resize, phone tab bar)
  useEffect(() => {
    const clamp = () => {
      const phone = window.innerWidth < 768;
      const maxX = Math.max(0, window.innerWidth - 72);
      const maxY = Math.max(0, window.innerHeight - (phone ? 150 : 90));
      setPosition((p: { x: number; y: number }) => {
        const x = Math.min(Math.max(8, Number(p?.x) || 0), maxX), y = Math.min(Math.max(70, Number(p?.y) || 0), maxY);
        return x === p?.x && y === p?.y ? p : { x, y };
      });
    };
    clamp();
    window.addEventListener('resize', clamp);
    window.addEventListener('orientationchange', clamp);
    return () => { window.removeEventListener('resize', clamp); window.removeEventListener('orientationchange', clamp); };
  }, []);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isClick, setIsClick] = useState(true);
  const buttonRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  // حفظ الموقع
  useEffect(() => {
    localStorage.setItem('shareButtonPosition', JSON.stringify(position));
  }, [position]);

  // إغلاق القائمة عند النقر خارجها
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // منع التمرير عند فتح القائمة
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  // بدء السحب
  const handleDragStart = (e: React.MouseEvent | React.TouchEvent) => {
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    
    const rect = buttonRef.current?.getBoundingClientRect();
    if (rect) {
      setDragOffset({
        x: clientX - rect.left,
        y: clientY - rect.top,
      });
    }
    
    setIsDragging(true);
    setIsClick(true);
    dragStartRef.current = { x: clientX, y: clientY };
    
    if ('touches' in e) {
      e.preventDefault();
    }
  };

  // أثناء السحب
  useEffect(() => {
    const handleDragMove = (e: MouseEvent | TouchEvent) => {
      if (!isDragging) return;
      
      const clientX = 'touches' in e ? (e as TouchEvent).touches[0].clientX : (e as MouseEvent).clientX;
      const clientY = 'touches' in e ? (e as TouchEvent).touches[0].clientY : (e as MouseEvent).clientY;
      
      // إذا تحرك أكثر من 20 بكسل، نعتبرها سحب وليس نقرة
      if (dragStartRef.current) {
        const dx = clientX - dragStartRef.current.x;
        const dy = clientY - dragStartRef.current.y;
        if (Math.sqrt(dx * dx + dy * dy) > 20) {
          setIsClick(false);
        }
      }
      
      let newX = clientX - dragOffset.x;
      let newY = clientY - dragOffset.y;
      
      const buttonSize = 72;
      newX = Math.max(10, Math.min(window.innerWidth - buttonSize - 10, newX));
      newY = Math.max(10, Math.min(window.innerHeight - buttonSize - 10, newY));
      
      setPosition({ x: newX, y: newY });
      
      if ('touches' in e) {
        e.preventDefault();
      }
    };

    const handleDragEnd = () => {
      setIsDragging(false);
      // ننتظر 100ms قبل reset عشان نعطي وقت للـ onClick
      setTimeout(() => {
        dragStartRef.current = null;
      }, 100);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleDragMove);
      document.addEventListener('touchmove', handleDragMove, { passive: false });
      document.addEventListener('mouseup', handleDragEnd);
      document.addEventListener('touchend', handleDragEnd);
    }

    return () => {
      document.removeEventListener('mousemove', handleDragMove);
      document.removeEventListener('touchmove', handleDragMove);
      document.removeEventListener('mouseup', handleDragEnd);
      document.removeEventListener('touchend', handleDragEnd);
    };
  }, [isDragging, dragOffset]);

  // معالجة النقر على الزر الرئيسي
  const handleMainClick = (e: React.MouseEvent) => {
    // منع النقر إذا كان السحب قد بدأ
    if (isDragging) {
      e.preventDefault();
      return;
    }
    
    // إذا كانت النقرة تعتبر سحب (تحرك أكثر من 20 بكسل)
    if (!isClick) {
      setIsClick(true);
      return;
    }
    
    // فتح/إغلاق القائمة
    setIsOpen(!isOpen);
  };

  const shareLinks = [
    {
      name: 'فيسبوك',
      icon: Facebook,
      color: '#1877f2',
      url: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
    },
    {
      name: 'تويتر',
      icon: Twitter,
      color: '#1da1f2',
      url: `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`,
    },
    {
      name: 'انستغرام',
      icon: Instagram,
      color: '#e1306c',
      url: `https://www.instagram.com/`,
    },
    {
      name: 'لينكدإن',
      icon: Linkedin,
      color: '#0077b5',
      url: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
    },
    {
      name: 'جيت هاب',
      icon: Github,
      color: '#ffffff',
      url: `https://github.com/`,
    },
    {
      name: 'يوتيوب',
      icon: Youtube,
      color: '#ff0000',
      url: `https://www.youtube.com/`,
    },
    {
      name: 'واتساب',
      icon: MessageCircle,
      color: '#25d366',
      url: `https://api.whatsapp.com/send?text=${encodeURIComponent(title + ' ' + url)}`,
    },
    {
      name: 'نسخ الرابط',
      icon: LinkIcon,
      color: '#00f5d4',
      url: '#',
      action: () => {
        navigator.clipboard.writeText(url).then(() => {
          alert('✅ تم نسخ الرابط!');
          setIsOpen(false);
        }).catch(() => {
          const textArea = document.createElement('textarea');
          textArea.value = url;
          document.body.appendChild(textArea);
          textArea.select();
          document.execCommand('copy');
          document.body.removeChild(textArea);
          alert('✅ تم نسخ الرابط!');
          setIsOpen(false);
        });
      },
    },
  ];

  return (
    <div 
      ref={buttonRef}
      className="fixed z-40 select-none"
      style={{ 
        left: `${position.x}px`, 
        top: `${position.y}px`,
        cursor: isDragging ? 'grabbing' : 'grab',
        touchAction: 'none',
      }}
    >
      {/* خلفية مظللة */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
          onClick={() => setIsOpen(false)}
        />
      )}

      <div className="relative z-50" ref={menuRef}>
        {/* أيقونة السحب */}
        <div 
          className="absolute -top-6 left-1/2 -translate-x-1/2 text-white/20 hover:text-white/50 transition-opacity duration-300 opacity-0 group-hover:opacity-100 text-[10px] whitespace-nowrap flex items-center gap-1 pointer-events-none"
          style={{ opacity: isDragging ? 1 : 0 }}
        >
          <Move className="w-3 h-3" />
          <span>اسحب للتحريك</span>
        </div>

        {/* زر الإغلاق (يظهر عند الفتح) */}
        {isOpen && (
          <button
            onClick={() => setIsOpen(false)}
            className="absolute inset-0 w-full h-full rounded-full bg-red-500/20 border border-red-500/30 text-red-400 hover:bg-red-500/30 transition-all duration-300 scale-110"
            style={{ width: '72px', height: '72px' }}
          >
            <X className="w-8 h-8 mx-auto" />
          </button>
        )}

        {/* الأزرار الفرعية */}
        <div className={`transition-all duration-500 ease-[cubic-bezier(0.175,0.885,0.32,1.275)] ${
          isOpen ? 'scale-100 opacity-100' : 'scale-0 opacity-0'
        }`}>
          {shareLinks.map((link, index) => {
            const Icon = link.icon;
            const angle = (index / shareLinks.length) * 2 * Math.PI - Math.PI / 2;
            const radius = 110;
            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle) * radius;

            return (
              <a
                key={index}
                href={link.action ? undefined : link.url}
                onClick={(e) => {
                  if (link.action) {
                    e.preventDefault();
                    link.action();
                  } else {
                    window.open(link.url, '_blank', 'noopener,noreferrer');
                    setIsOpen(false);
                  }
                }}
                target="_blank"
                rel="noopener noreferrer"
                className="absolute rounded-full flex items-center justify-center transition-all duration-300 hover:scale-125 hover:shadow-2xl"
                style={{
                  width: '52px',
                  height: '52px',
                  backgroundColor: '#150928',
                  border: `2px solid ${link.color}`,
                  color: link.color,
                  boxShadow: `0 0 20px ${link.color}33`,
                  transform: isOpen ? `translate(${x}px, ${y}px)` : 'translate(0, 0)',
                  opacity: isOpen ? 1 : 0,
                  transitionDelay: `${index * 0.04}s`,
                  left: '10px',
                  top: '10px',
                }}
              >
                <Icon className="w-5 h-5" />
              </a>
            );
          })}
        </div>

        {/* الزر الرئيسي */}
        <div
          className="group relative"
          onMouseDown={handleDragStart}
          onTouchStart={handleDragStart}
        >
          <button
            onClick={handleMainClick}
            className={`w-[72px] h-[72px] rounded-full flex items-center justify-center transition-all duration-300 ${
              isOpen 
                ? 'bg-gradient-to-br from-purple-600 to-purple-800 rotate-45 scale-95' 
                : 'bg-gradient-to-br from-purple-500 to-purple-700 hover:scale-110'
            }`}
            style={{
              boxShadow: isOpen 
                ? '0 0 40px rgba(138, 43, 226, 0.6)' 
                : '0 0 25px rgba(138, 43, 226, 0.5)',
              cursor: isDragging ? 'grabbing' : 'grab',
            }}
          >
            <Share2 className={`w-8 h-8 text-white transition-transform duration-300 ${
              isOpen ? 'rotate-180' : ''
            }`} />
            
            {/* نبضات حول الزر */}
            {!isOpen && !isDragging && (
              <>
                <span className="absolute inset-0 rounded-full animate-ping bg-purple-500/20" />
                <span className="absolute inset-[-8px] rounded-full animate-pulse bg-purple-500/10" />
              </>
            )}
          </button>
          
          {/* تلميح السحب */}
          {!isOpen && !isDragging && (
            <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-white/20 text-[10px] whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
              اسحب للتحريك
            </div>
          )}
        </div>
      </div>
    </div>
  );
}