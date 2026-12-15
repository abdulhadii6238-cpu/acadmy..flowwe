import { useMemo, useState } from 'react';
import { Archive, DoorOpen, Plus, School, Users, X } from 'lucide-react';
import { Card, CardHeader, Button, Input } from '../components/ui';
import { PageHeader } from '../components/Sidebar';
import { useApp } from '../store/AppContext';
import { useAuth } from '../auth/AuthContext';
import { canManageSettings } from '../auth/permissions';
import { ApiError, api } from '../lib/api';

function AddClassForm({ onDone }: { onDone: () => void }) {
  const { createClass } = useApp();
  const [name, setName] = useState('');
  const [teacher, setTeacher] = useState('');
  const [room, setRoom] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError('');
    if (!name.trim()) { setError('Class name is required.'); return; }
    setBusy(true);
    try {
      await createClass({ name: name.trim(), classTeacher: teacher.trim(), room: room.trim() });
      onDone();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not create the class.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <div>
        <label htmlFor="class-name" className="mb-1 block text-xs font-semibold text-slate-600">Class name *</label>
        <Input id="class-name" value={name} onChange={setName} placeholder="e.g. Grade 9" />
      </div>
      <div>
        <label htmlFor="class-teacher" className="mb-1 block text-xs font-semibold text-slate-600">Homeroom teacher</label>
        <Input id="class-teacher" value={teacher} onChange={setTeacher} placeholder="Optional" />
      </div>
      <div>
        <label htmlFor="class-room" className="mb-1 block text-xs font-semibold text-slate-600">Room</label>
        <Input id="class-room" value={room} onChange={setRoom} placeholder="Optional" />
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="flex justify-end gap-2 pt-1">
        <Button variant="ghost" onClick={onDone}>Cancel</Button>
        <Button onClick={() => void submit()} disabled={busy}>{busy ? 'Saving…' : 'Create Class'}</Button>
      </div>
    </div>
  );
}

function AddSectionForm({ classId, className, existing, onDone }: {
  classId: string; className: string; existing: string[]; onDone: () => void;
}) {
  const { createSection } = useApp();
  const [section, setSection] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError('');
    const value = section.trim();
    if (!value) { setError('Section name is required.'); return; }
    if (existing.some((s) => s.toLowerCase() === value.toLowerCase())) {
      setError(`Section ${value} already exists in ${className}.`);
      return;
    }
    setBusy(true);
    try {
      await createSection(classId, value);
      onDone();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not create the section.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-500">New section for <span className="font-semibold text-slate-900">{className}</span></p>
      <div>
        <label htmlFor="section-name" className="mb-1 block text-xs font-semibold text-slate-600">Section (1-8 characters) *</label>
        <Input
          id="section-name"
          value={section}
          onChange={(v) => setSection(v.slice(0, 8))}
          placeholder="e.g. A"
        />
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="flex justify-end gap-2 pt-1">
        <Button variant="ghost" onClick={onDone}>Cancel</Button>
        <Button onClick={() => void submit()} disabled={busy}>{busy ? 'Saving…' : 'Add Section'}</Button>
      </div>
    </div>
  );
}

export function ClassesPage() {
  const { students, attendance, classes, today, refresh } = useApp();
  const { user } = useAuth();
  const isAdmin = user?.role === 'Administrator';
  const canArchive = canManageSettings(user?.role ?? 'Attendance Tracker');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showAddClass, setShowAddClass] = useState(false);
  const [sectionFor, setSectionFor] = useState<{ id: string; name: string; sections: string[] } | null>(null);
  const [pageError, setPageError] = useState('');

  const toggleArchive = async (classId: string, archived: boolean) => {
    setBusyId(classId);
    setPageError('');
    try {
      await api.setClassArchived(classId, archived);
      await refresh();
    } catch (e) {
      setPageError(e instanceof ApiError ? e.message : 'Could not archive the class.');
    } finally {
      setBusyId(null);
    }
  };

  const rows = useMemo(() =>
    classes.flatMap((c) =>
      c.sections.map((sec) => {
        const sectionStudents = students.filter((s) => s.className === c.name && s.section === sec && s.status === 'active');
        const present = sectionStudents.filter((s) => attendance[`${today}|${s.id}`] === 'present').length;
        return {
          id: `${c.id}-${sec}`,
          name: c.name,
          section: sec,
          classTeacher: c.classTeacher,
          room: c.room,
          count: sectionStudents.length,
          present,
        };
      })
    ), [students, attendance, classes, today]);

  const totalStudents = rows.reduce((a, r) => a + r.count, 0);

  return (
    <div className="space-y-6">
      <PageHeader title="Classes & Sections" subtitle="Structure of grades, sections, and their homeroom teachers." />

      {pageError && (
        <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">{pageError}</div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="flex items-center gap-4 p-5">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-600"><School className="h-5 w-5" /></div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Grades</p>
            <p className="text-2xl font-bold text-slate-900">{classes.length}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-4 p-5">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600"><DoorOpen className="h-5 w-5" /></div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Sections</p>
            <p className="text-2xl font-bold text-slate-900">{rows.length}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-4 p-5">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-amber-50 text-amber-600"><Users className="h-5 w-5" /></div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Active Students</p>
            <p className="text-2xl font-bold text-slate-900">{totalStudents}</p>
          </div>
        </Card>
      </div>

      {showAddClass && (
        <Card className="p-5">
          <CardHeader title="Add Class" subtitle="Creates a new grade, saved permanently via the API." />
          <AddClassForm onDone={() => setShowAddClass(false)} />
        </Card>
      )}

      {isAdmin && (
        <div className="flex justify-end">
          <Button onClick={() => { setShowAddClass((v) => !v); setSectionFor(null); }}>
            <Plus className="h-4 w-4" /> Add Class
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        {classes.map((c) => (
          <Card key={c.id}>
            <CardHeader
              title={c.name}
              subtitle={`Homeroom: ${c.classTeacher || '—'}`}
              action={isAdmin && (
                <button
                  type="button"
                  onClick={() => { setSectionFor({ id: c.id, name: c.name, sections: c.sections }); setShowAddClass(false); }}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-blue-600 ring-1 ring-inset ring-blue-200 hover:bg-blue-50"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Section
                </button>
              )}
            />
            <div className="space-y-3 px-5 py-4">
              <div className="flex items-center justify-between text-sm text-slate-600">
                <span>Room</span>
                <span className="font-medium text-slate-900">{c.room || '—'}</span>
              </div>
              <div className="flex items-center justify-between text-sm text-slate-600">
                <span>Total students</span>
                <span className="font-medium text-slate-900">{students.filter((s) => s.className === c.name && s.status === 'active').length}</span>
              </div>
              {canArchive && (
                <div className="pt-1">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={busyId === c.id}
                    onClick={() => void toggleArchive(c.id, true)}
                  >
                    <Archive className="h-3.5 w-3.5" /> Archive Class
                  </Button>
                </div>
              )}
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Sections</p>
                <div className="flex flex-wrap gap-2">
                  {c.sections.length === 0 && (
                    <span className="text-xs text-slate-400">No sections yet{isAdmin ? ' — use Add Section' : ''}.</span>
                  )}
                  {c.sections.map((sec) => {
                    const r = rows.find((x) => x.name === c.name && x.section === sec);
                    if (!r) return null;
                    return (
                      <span key={sec} className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                        Section {sec}
                        <span className="rounded-full bg-white px-2 py-0.5 text-[11px] text-slate-500">{r.count} students</span>
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {sectionFor && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-start justify-between">
              <h3 className="text-base font-bold text-slate-900">Add Section</h3>
              <button
                type="button"
                onClick={() => setSectionFor(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <AddSectionForm
              classId={sectionFor.id}
              className={sectionFor.name}
              existing={sectionFor.sections}
              onDone={() => setSectionFor(null)}
            />
          </div>
        </div>
      )}

      {classes.length === 0 && !showAddClass && (
        <Card className="p-10 text-center">
          <p className="text-sm font-medium text-slate-900">No classes yet</p>
          <p className="mt-1 text-sm text-slate-500">
            {isAdmin ? 'Use the Add Class button above to create your first class.' : 'Ask an administrator to create classes.'}
          </p>
        </Card>
      )}
    </div>
  );
}
