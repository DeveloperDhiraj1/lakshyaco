import React, { useMemo, useState } from 'react';
import { Activity, Download, Share2 } from 'lucide-react';
import GlassCard from '../ui/GlassCard';
import { useDispatch } from 'react-redux';
import { addToast } from '../../store/slices/uiSlice';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function roundedRect(context, x, y, width, height, radius, color) {
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
  context.fill();
}

function createProgressImage({ name, attempts, averageAccuracy, bestAccuracy }) {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Image export is not supported in this browser.');

  context.fillStyle = '#fffaf0';
  context.fillRect(0, 0, canvas.width, canvas.height);
  const accent = context.createLinearGradient(0, 0, canvas.width, canvas.height);
  accent.addColorStop(0, '#f59e0b');
  accent.addColorStop(1, '#fb923c');
  context.fillStyle = accent;
  context.fillRect(0, 0, canvas.width, 18);

  context.fillStyle = '#92400e';
  context.font = '700 22px Inter, Arial, sans-serif';
  context.fillText('LAKSHYACO  /  WEEKLY PROGRESS', 72, 92);

  context.fillStyle = '#172033';
  context.font = '700 54px Inter, Arial, sans-serif';
  context.fillText(`${name ? `${name}'s` : 'Your'} learning momentum`, 72, 170, 1040);

  context.fillStyle = '#64748b';
  context.font = '400 25px Inter, Arial, sans-serif';
  context.fillText('A snapshot of the last 7 days of preparation', 74, 218);

  const tiles = [
    { label: 'MOCK TESTS', value: String(attempts), accent: '#b45309' },
    { label: 'AVERAGE ACCURACY', value: `${averageAccuracy}%`, accent: '#047857' },
    { label: 'BEST ACCURACY', value: `${bestAccuracy}%`, accent: '#6d28d9' }
  ];
  const tileY = 278;
  const tileWidth = 326;
  const tileGap = 28;
  tiles.forEach((tile, index) => {
    const x = 72 + index * (tileWidth + tileGap);
    roundedRect(context, x, tileY, tileWidth, 190, 22, '#ffffff');
    context.fillStyle = '#64748b';
    context.font = '700 17px Inter, Arial, sans-serif';
    context.fillText(tile.label, x + 26, tileY + 48);
    context.fillStyle = tile.accent;
    context.font = '700 62px Inter, Arial, sans-serif';
    context.fillText(tile.value, x + 26, tileY + 132);
  });

  context.fillStyle = '#475569';
  context.font = '600 22px Inter, Arial, sans-serif';
  context.fillText('Keep showing up. Every attempt moves you forward.', 72, 538);
  context.fillStyle = '#94a3b8';
  context.font = '500 18px Inter, Arial, sans-serif';
  context.fillText('lakshyaco.me', 72, 580);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Could not create your progress image.'));
    }, 'image/png');
  });
}

function downloadBlob(blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'lakshyaco-weekly-progress.png';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

async function copyText(value) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch (_) {
      // Continue with the legacy fallback when clipboard permission is unavailable.
    }
  }

  const input = document.createElement('textarea');
  input.value = value;
  input.setAttribute('readonly', '');
  input.style.position = 'fixed';
  input.style.opacity = '0';
  document.body.appendChild(input);
  input.select();
  const copied = document.execCommand('copy');
  input.remove();
  return copied;
}

export default function WeeklyProgressCard({ scores = [], studentName = '' }) {
  const dispatch = useDispatch();
  const [sharing, setSharing] = useState(false);
  const weeklyStats = useMemo(() => {
    const cutoff = Date.now() - WEEK_MS;
    const recent = scores.filter((score) => {
      const timestamp = new Date(score.date).getTime();
      return Number.isFinite(timestamp) && timestamp >= cutoff && timestamp <= Date.now();
    });
    const accuracies = recent.map((score) => Number(score.accuracy)).filter(Number.isFinite);
    return {
      attempts: recent.length,
      averageAccuracy: accuracies.length
        ? Math.round(accuracies.reduce((sum, value) => sum + value, 0) / accuracies.length)
        : 0,
      bestAccuracy: accuracies.length ? Math.max(...accuracies) : 0
    };
  }, [scores]);

  const handleShare = async () => {
    if (!weeklyStats.attempts || sharing) return;
    setSharing(true);
    const shareText = `I completed ${weeklyStats.attempts} mock ${weeklyStats.attempts === 1 ? 'test' : 'tests'} in the last 7 days with ${weeklyStats.averageAccuracy}% average accuracy on LakshyaCo. ${window.location.origin}`;

    try {
      const blob = await createProgressImage({
        name: studentName.trim().split(/\s+/)[0],
        ...weeklyStats
      });
      const file = typeof File === 'undefined'
        ? null
        : new File([blob], 'lakshyaco-weekly-progress.png', { type: 'image/png' });

      if (file && navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: 'My LakshyaCo weekly progress',
          text: shareText,
          files: [file]
        });
        return;
      }

      downloadBlob(blob);
      if (navigator.share) {
        await navigator.share({ title: 'My LakshyaCo weekly progress', text: shareText });
      } else {
        const copied = await copyText(shareText);
        dispatch(addToast({
          message: copied
            ? 'Progress image downloaded and share caption copied.'
            : 'Progress image downloaded. You can share it from your gallery.',
          type: 'success'
        }));
      }
    } catch (error) {
      if (error.name !== 'AbortError') {
        dispatch(addToast({ message: 'Could not share your progress. Please try again.', type: 'error' }));
      }
    } finally {
      setSharing(false);
    }
  };

  return (
    <GlassCard className="!p-5 sm:!p-6" hover={false}>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-orange-700 dark:text-orange-400">
            <Activity className="h-4 w-4" />
            <p className="text-[10px] font-bold uppercase tracking-[0.2em]">Last 7 days</p>
          </div>
          <h2 className="mt-2 font-display text-xl font-bold text-slate-900 dark:text-white">Your learning momentum</h2>
          <div className="mt-4 grid grid-cols-3 gap-2 sm:max-w-xl sm:gap-4">
            <ProgressMetric label="Mock tests" value={weeklyStats.attempts} />
            <ProgressMetric label="Avg. accuracy" value={`${weeklyStats.averageAccuracy}%`} />
            <ProgressMetric label="Best accuracy" value={`${weeklyStats.bestAccuracy}%`} />
          </div>
        </div>
        <button
          type="button"
          onClick={handleShare}
          disabled={!weeklyStats.attempts || sharing}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-primary px-4 py-2.5 text-sm font-bold text-slate-950 shadow-sm transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {sharing ? <Download className="h-4 w-4 animate-pulse" /> : <Share2 className="h-4 w-4" />}
          {weeklyStats.attempts ? (sharing ? 'Preparing card…' : 'Share progress') : 'Take a mock to unlock'}
        </button>
      </div>
      <p className="mt-4 text-xs leading-5 text-slate-500 dark:text-slate-400">
        Your first name and weekly stats appear on the card; your email and other account details stay private.
      </p>
    </GlassCard>
  );
}

function ProgressMetric({ label, value }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-200 bg-white/70 px-3 py-2.5 dark:border-white/10 dark:bg-white/[0.03]">
      <p className="truncate text-[10px] font-semibold text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">{value}</p>
    </div>
  );
}
