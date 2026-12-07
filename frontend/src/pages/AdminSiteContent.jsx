import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Eye, EyeOff, Loader2, RefreshCw, Trash2, Upload, Users, GraduationCap, Save
} from 'lucide-react';

import GlassCard from '../components/ui/GlassCard';
import GradientButton from '../components/ui/GradientButton';
import { Input } from '../components/ui/input';
import { addToast } from '../store/slices/uiSlice';
import {
  deleteSiteGalleryItem,
  fetchAdminSiteContent,
  replaceGalleryImage,
  seedDefaultStudents,
  toggleGalleryItem,
  updateGalleryItem,
  uploadPromoPoster,
  uploadStudentImage,
  uploadTeacherImage,
} from '../store/slices/siteSlice';

function UploadCard({ title, desc, onUpload, uploading, children }) {
  return (
    <GlassCard className="!p-6">
      <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">{title}</h3>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{desc}</p>
      <div className="mt-4 space-y-3">{children}</div>
      {onUpload && (
        <GradientButton type="button" className="mt-4" disabled={uploading} onClick={onUpload}>
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          Upload
        </GradientButton>
      )}
    </GlassCard>
  );
}

function StudentGalleryAdmin({ items, onDelete, dispatch }) {
  const [edits, setEdits] = useState({});
  const [busyId, setBusyId] = useState(null);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    const next = {};
    (items || []).forEach((item) => {
      next[item._id] = { name: item.name || '', role: item.role || '' };
    });
    setEdits(next);
  }, [items]);

  const toast = (message, type) => dispatch(addToast({ message, type }));

  const handleSave = async (id) => {
    setBusyId(id);
    const payload = edits[id];
    const action = await dispatch(updateGalleryItem({ type: 'student', id, payload }));
    setBusyId(null);
    if (updateGalleryItem.fulfilled.match(action)) {
      toast('Student profile updated', 'success');
    } else {
      toast(action.payload || 'Update failed', 'error');
    }
  };

  const handleReplace = async (id, file) => {
    if (!file) return;
    setBusyId(id);
    const action = await dispatch(replaceGalleryImage({ type: 'student', id, file }));
    setBusyId(null);
    if (replaceGalleryImage.fulfilled.match(action)) {
      toast('Student photo replaced', 'success');
    } else {
      toast(action.payload || 'Replace failed', 'error');
    }
  };

  const handleToggle = async (id) => {
    setBusyId(id);
    const action = await dispatch(toggleGalleryItem({ type: 'student', id }));
    setBusyId(null);
    if (toggleGalleryItem.fulfilled.match(action)) {
      toast('Visibility updated', 'success');
    } else {
      toast(action.payload || 'Toggle failed', 'error');
    }
  };

  const handleSeed = async (replace) => {
    if (replace && !window.confirm('Replace all student photos with the default set? This cannot be undone.')) {
      return;
    }
    setSeeding(true);
    const action = await dispatch(seedDefaultStudents({ replace }));
    setSeeding(false);
    if (seedDefaultStudents.fulfilled.match(action)) {
      toast(replace ? 'Default students restored' : 'Default students loaded', 'success');
    } else {
      toast(action.payload || 'Restore failed', 'error');
    }
  };

  if (!items?.length) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-slate-500">No student photos yet. Upload one above or restore the default set.</p>
        <GradientButton type="button" disabled={seeding} onClick={() => handleSeed(false)}>
          {seeding ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          Load default Indian students
        </GradientButton>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <GradientButton type="button" variant="ghost" disabled={seeding} onClick={() => handleSeed(false)}>
          {seeding ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          Load defaults (if empty)
        </GradientButton>
        <GradientButton type="button" variant="ghost" disabled={seeding} onClick={() => handleSeed(true)}>
          {seeding ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          Restore all defaults
        </GradientButton>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => {
          const edit = edits[item._id] || { name: item.name || '', role: item.role || '' };
          const isBusy = busyId === item._id;
          return (
            <div
              key={item._id}
              className={`overflow-hidden rounded-xl border bg-white/[0.03] ${
                item.active === false ? 'border-slate-100 dark:border-white/5 opacity-60' : 'border-slate-200 dark:border-white/10'
              }`}
            >
              <div className="relative">
                <img
                  src={item.imageUrl}
                  alt={item.name || 'Student'}
                  className="aspect-[4/5] w-full object-cover"
                />
                {item.active === false && (
                  <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-xs text-slate-600 dark:text-slate-300">
                    Hidden
                  </span>
                )}
              </div>
              <div className="space-y-2 p-3">
                <Input
                  placeholder="Student name"
                  value={edit.name}
                  onChange={(e) => setEdits({ ...edits, [item._id]: { ...edit, name: e.target.value } })}
                  className="border-slate-200 dark:border-white/10 bg-white/[0.04] text-slate-900 dark:text-white"
                />
                <Input
                  placeholder="Exam / achievement"
                  value={edit.role}
                  onChange={(e) => setEdits({ ...edits, [item._id]: { ...edit, role: e.target.value } })}
                  className="border-slate-200 dark:border-white/10 bg-white/[0.04] text-slate-900 dark:text-white"
                />
                <input
                  type="file"
                  accept="image/*"
                  disabled={isBusy}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleReplace(item._id, file);
                    e.target.value = '';
                  }}
                  className="block w-full text-xs text-slate-500 dark:text-slate-400 file:mr-2 file:rounded-lg file:border-0 file:bg-white/10 file:px-2 file:py-1.5 file:text-slate-900 dark:text-white"
                />
                <div className="flex flex-wrap gap-2">
                  <GradientButton
                    type="button"
                    className="flex-1 !py-2 text-xs"
                    disabled={isBusy}
                    onClick={() => handleSave(item._id)}
                  >
                    {isBusy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
                    Save
                  </GradientButton>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleToggle(item._id)}
                    className="rounded-lg border border-slate-200 dark:border-white/10 p-2 text-slate-600 dark:text-slate-300 hover:bg-white/5"
                    aria-label={item.active === false ? 'Show on homepage' : 'Hide from homepage'}
                  >
                    {item.active === false ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onDelete('student', item._id)}
                    className="rounded-lg border border-rose-500/20 p-2 text-rose-300 hover:bg-rose-500/10"
                    aria-label="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function GalleryGrid({ items, type, onDelete }) {
  if (!items?.length) {
    return <p className="text-sm text-slate-500">No items uploaded yet.</p>;
  }
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <div key={item._id} className="overflow-hidden rounded-xl border border-slate-200 dark:border-white/10 bg-white/[0.03]">
          <img src={item.imageUrl} alt={item.title || item.name || 'Gallery'} className="aspect-video w-full object-cover" />
          <div className="flex items-center justify-between gap-2 p-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{item.title || item.name || 'Untitled'}</p>
              {(item.role || item.link) && (
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">{item.role || item.link}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDelete(type, item._id)}
              className="rounded-lg p-2 text-rose-300 hover:bg-rose-500/10"
              aria-label="Delete"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

function TeacherGalleryAdmin({ items, onDelete, dispatch }) {
  const [edits, setEdits] = useState({});
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    setEdits(Object.fromEntries((items || []).map((item) => [item._id, {
      name: item.name || '', role: item.role || '', subject: item.subject || '', experience: item.experience || '', profileUrl: item.profileUrl || ''
    }])));
  }, [items]);

  const save = async (id) => {
    setBusyId(id);
    const action = await dispatch(updateGalleryItem({ type: 'teacher', id, payload: edits[id] }));
    setBusyId(null);
    dispatch(addToast({ message: updateGalleryItem.fulfilled.match(action) ? 'Teacher profile updated' : (action.payload || 'Update failed'), type: updateGalleryItem.fulfilled.match(action) ? 'success' : 'error' }));
  };

  const toggle = async (id) => {
    setBusyId(id);
    const action = await dispatch(toggleGalleryItem({ type: 'teacher', id }));
    setBusyId(null);
    dispatch(addToast({ message: toggleGalleryItem.fulfilled.match(action) ? 'Teacher visibility updated' : (action.payload || 'Update failed'), type: toggleGalleryItem.fulfilled.match(action) ? 'success' : 'error' }));
  };

  if (!items?.length) return <p className="text-sm text-slate-500">No teacher profiles uploaded yet.</p>;
  return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{items.map((item) => {
    const edit = edits[item._id] || {};
    const busy = busyId === item._id;
    const set = (key, value) => setEdits({ ...edits, [item._id]: { ...edit, [key]: value } });
    return <div key={item._id} className={`overflow-hidden rounded-xl border bg-white/[0.03] ${item.active === false ? 'border-slate-100 opacity-60 dark:border-white/5' : 'border-slate-200 dark:border-white/10'}`}>
      <img src={item.imageUrl} alt={item.name || 'Teacher'} className="aspect-[4/3] w-full object-cover" loading="lazy" />
      <div className="space-y-2 p-3">
        <Input placeholder="Teacher name" value={edit.name || ''} onChange={(e) => set('name', e.target.value)} className="border-slate-200 bg-white/[0.04] text-slate-900 dark:border-white/10 dark:text-white" />
        <Input placeholder="Role" value={edit.role || ''} onChange={(e) => set('role', e.target.value)} className="border-slate-200 bg-white/[0.04] text-slate-900 dark:border-white/10 dark:text-white" />
        <Input placeholder="Subject" value={edit.subject || ''} onChange={(e) => set('subject', e.target.value)} className="border-slate-200 bg-white/[0.04] text-slate-900 dark:border-white/10 dark:text-white" />
        <div className="grid grid-cols-2 gap-2"><Input placeholder="Experience" value={edit.experience || ''} onChange={(e) => set('experience', e.target.value)} className="border-slate-200 bg-white/[0.04] text-slate-900 dark:border-white/10 dark:text-white" /><Input placeholder="Profile URL" value={edit.profileUrl || ''} onChange={(e) => set('profileUrl', e.target.value)} className="border-slate-200 bg-white/[0.04] text-slate-900 dark:border-white/10 dark:text-white" /></div>
        <div className="flex gap-2"><GradientButton type="button" className="flex-1 !py-2 text-xs" disabled={busy} onClick={() => save(item._id)}>{busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />} Save</GradientButton><button type="button" disabled={busy} onClick={() => toggle(item._id)} className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-white/5 dark:border-white/10 dark:text-slate-300" aria-label={item.active === false ? 'Show teacher' : 'Hide teacher'}>{item.active === false ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}</button><button type="button" disabled={busy} onClick={() => onDelete('teacher', item._id)} className="rounded-lg border border-rose-500/20 p-2 text-rose-300 hover:bg-rose-500/10" aria-label="Delete teacher"><Trash2 className="h-4 w-4" /></button></div>
      </div>
    </div>;
  })}</div>;
}

export default function AdminSiteContent() {
  const dispatch = useDispatch();
  const { admin, uploading } = useSelector((s) => s.site);
  const [posterFile, setPosterFile] = useState(null);
  const [posterTitle, setPosterTitle] = useState('');
  const [posterLink, setPosterLink] = useState('');
  const [teacherFile, setTeacherFile] = useState(null);
  const [teacherName, setTeacherName] = useState('');
  const [teacherRole, setTeacherRole] = useState('Teacher');
  const [teacherSubject, setTeacherSubject] = useState('');
  const [teacherExperience, setTeacherExperience] = useState('');
  const [teacherProfileUrl, setTeacherProfileUrl] = useState('');
  const [studentFile, setStudentFile] = useState(null);
  const [studentName, setStudentName] = useState('');
  const [studentRole, setStudentRole] = useState('Student');

  useEffect(() => {
    dispatch(fetchAdminSiteContent());
  }, [dispatch]);

  const handlePosterUpload = async () => {
    if (!posterFile) {
      dispatch(addToast({ message: 'Select a poster image', type: 'error' }));
      return;
    }
    const action = await dispatch(uploadPromoPoster({ file: posterFile, title: posterTitle, link: posterLink }));
    if (uploadPromoPoster.fulfilled.match(action)) {
      dispatch(addToast({ message: 'Promo poster added', type: 'success' }));
      setPosterFile(null);
      setPosterTitle('');
      setPosterLink('');
    } else {
      dispatch(addToast({ message: action.payload || 'Upload failed', type: 'error' }));
    }
  };

  const handleTeacherUpload = async () => {
    if (!teacherFile) {
      dispatch(addToast({ message: 'Select a teacher photo', type: 'error' }));
      return;
    }
    const action = await dispatch(uploadTeacherImage({ file: teacherFile, name: teacherName, role: teacherRole, subject: teacherSubject, experience: teacherExperience, profileUrl: teacherProfileUrl }));
    if (uploadTeacherImage.fulfilled.match(action)) {
      dispatch(addToast({ message: 'Teacher photo uploaded', type: 'success' }));
      setTeacherFile(null);
      setTeacherName('');
      setTeacherSubject('');
      setTeacherExperience('');
      setTeacherProfileUrl('');
    } else {
      dispatch(addToast({ message: action.payload || 'Upload failed', type: 'error' }));
    }
  };

  const handleStudentUpload = async () => {
    if (!studentFile) {
      dispatch(addToast({ message: 'Select a student photo', type: 'error' }));
      return;
    }
    const action = await dispatch(uploadStudentImage({ file: studentFile, name: studentName, role: studentRole }));
    if (uploadStudentImage.fulfilled.match(action)) {
      dispatch(addToast({ message: 'Student photo uploaded', type: 'success' }));
      setStudentFile(null);
      setStudentName('');
    } else {
      dispatch(addToast({ message: action.payload || 'Upload failed', type: 'error' }));
    }
  };

  const handleDelete = async (type, id) => {
    const action = await dispatch(deleteSiteGalleryItem({ type, id }));
    if (deleteSiteGalleryItem.fulfilled.match(action)) {
      dispatch(addToast({ message: 'Item removed', type: 'success' }));
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-neon-cyan">Site CMS</p>
        <h1 className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-white">
          Banners, Posters & Gallery
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Manage promo posters, teacher profiles and student showcase images.
        </p>
      </div>

      <UploadCard
        title="Promo Posters"
        desc="Carousel / promo posters shown on the homepage."
        onUpload={handlePosterUpload}
        uploading={uploading}
      >
        <Input placeholder="Poster title" value={posterTitle} onChange={(e) => setPosterTitle(e.target.value)} className="border-slate-200 dark:border-white/10 bg-white/[0.04] text-slate-900 dark:text-white" />
        <Input placeholder="Link URL (optional)" value={posterLink} onChange={(e) => setPosterLink(e.target.value)} className="border-slate-200 dark:border-white/10 bg-white/[0.04] text-slate-900 dark:text-white" />
        <input type="file" accept="image/*" onChange={(e) => setPosterFile(e.target.files?.[0] || null)} className="block w-full text-sm text-slate-500 dark:text-slate-400 file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-slate-900 dark:text-white" />
        <GalleryGrid items={admin?.promoPosters} type="poster" onDelete={handleDelete} />
      </UploadCard>

      <UploadCard
        title="Teacher Gallery"
        desc="Teacher photos displayed in the Our Mentors section on the homepage."
        onUpload={handleTeacherUpload}
        uploading={uploading}
      >
        <div className="flex items-center gap-2 text-neon-cyan"><GraduationCap className="h-4 w-4" /> Teacher profile</div>
        <Input placeholder="Teacher name" value={teacherName} onChange={(e) => setTeacherName(e.target.value)} className="border-slate-200 dark:border-white/10 bg-white/[0.04] text-slate-900 dark:text-white" />
        <Input placeholder="Role (e.g. Senior Faculty)" value={teacherRole} onChange={(e) => setTeacherRole(e.target.value)} className="border-slate-200 dark:border-white/10 bg-white/[0.04] text-slate-900 dark:text-white" />
        <div className="grid gap-3 sm:grid-cols-2">
          <Input placeholder="Subject (e.g. Mathematics)" value={teacherSubject} onChange={(e) => setTeacherSubject(e.target.value)} className="border-slate-200 dark:border-white/10 bg-white/[0.04] text-slate-900 dark:text-white" />
          <Input placeholder="Experience (e.g. 8+ years)" value={teacherExperience} onChange={(e) => setTeacherExperience(e.target.value)} className="border-slate-200 dark:border-white/10 bg-white/[0.04] text-slate-900 dark:text-white" />
        </div>
        <Input placeholder="Teacher profile / course URL (optional)" value={teacherProfileUrl} onChange={(e) => setTeacherProfileUrl(e.target.value)} className="border-slate-200 dark:border-white/10 bg-white/[0.04] text-slate-900 dark:text-white" />
        <input type="file" accept="image/*" onChange={(e) => setTeacherFile(e.target.files?.[0] || null)} className="block w-full text-sm text-slate-500 dark:text-slate-400 file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-slate-900 dark:text-white" />
        <TeacherGalleryAdmin items={admin?.teacherGallery} onDelete={handleDelete} dispatch={dispatch} />
      </UploadCard>

      <UploadCard
        title="Student Gallery"
        desc="Edit names, replace photos, show/hide students on the homepage showcase."
        onUpload={handleStudentUpload}
        uploading={uploading}
      >
        <div className="flex items-center gap-2 text-neon-purple"><Users className="h-4 w-4" /> Add new student</div>
        <Input placeholder="Student name" value={studentName} onChange={(e) => setStudentName(e.target.value)} className="border-slate-200 dark:border-white/10 bg-white/[0.04] text-slate-900 dark:text-white" />
        <Input placeholder="Exam / achievement" value={studentRole} onChange={(e) => setStudentRole(e.target.value)} className="border-slate-200 dark:border-white/10 bg-white/[0.04] text-slate-900 dark:text-white" />
        <input type="file" accept="image/*" onChange={(e) => setStudentFile(e.target.files?.[0] || null)} className="block w-full text-sm text-slate-500 dark:text-slate-400 file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-slate-900 dark:text-white" />
        <StudentGalleryAdmin items={admin?.studentGallery} onDelete={handleDelete} dispatch={dispatch} />
      </UploadCard>
    </div>
  );
}
