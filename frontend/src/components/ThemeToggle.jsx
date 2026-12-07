import { useDispatch, useSelector } from 'react-redux';
import { Moon, Sun } from 'lucide-react';

import { toggleDarkMode } from '../store/slices/uiSlice';
import { Button } from './ui/button';
import { cn } from '../lib/utils';

export default function ThemeToggle({ className, size = 'icon' }) {
  const dispatch = useDispatch();
  const { darkMode } = useSelector((s) => s.ui);

  return (
    <Button
      type="button"
      variant="outline"
      size={size}
      onClick={() => dispatch(toggleDarkMode())}
      aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
      title={darkMode ? 'Light mode' : 'Dark mode'}
      className={cn(
        'border-border bg-card text-foreground hover:bg-muted',
        className
      )}
    >
      {darkMode ? <Sun className="h-4 w-4 text-orange-400" /> : <Moon className="h-4 w-4 text-violet-500" />}
    </Button>
  );
}
