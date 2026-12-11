import { useState, useEffect } from 'react';
import { X, Edit2, Trash2, Plus, FileText, Code, BookOpen } from 'lucide-react';
import { Template } from '../types';

interface TemplateManagerProps {
  isOpen: boolean;
  onClose: () => void;
  templates: Template[];
  onAdd: (name: string, content: string, docType: Template['doc_type'], tags: string[], project: string) => void;
  onEdit: (id: string, updates: Partial<Omit<Template, 'id' | 'created_at'>>) => void;
  onDelete: (id: string) => void;
}

const DOC_TYPE_ICONS: Record<string, React.ReactNode> = {
  NOTE: <FileText size={12} className="text-vault-note" />,
  SNIPPET: <Code size={12} className="text-vault-snippet" />,
  JOURNAL: <BookOpen size={12} className="text-vault-journal" />,
};

const INPUT_CLS = "w-full bg-vault-dark border border-vault-border rounded-lg px-3 py-2 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-vault-accent/50 transition-colors";
const SELECT_CLS = "bg-vault-dark border border-vault-border rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-vault-accent/50 transition-colors";

export function TemplateManager({ isOpen, onClose, templates, onAdd, onEdit, onDelete }: TemplateManagerProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showNewForm, setShowNewForm] = useState(false);
  const [form, setForm] = useState({ name: '', content: '', doc_type: 'NOTE' as Template['doc_type'], tags: '', project: '' });
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) { setEditingId(null); setShowNewForm(false); resetForm(); }
  }, [isOpen]);

  const resetForm = () => setForm({ name: '', content: '', doc_type: 'NOTE', tags: '', project: '' });

  const handleEditStart = (t: Template) => {
    setEditingId(t.id);
    setShowNewForm(false);
    setForm({ name: t.name, content: t.content, doc_type: t.doc_type, tags: t.tags.join(', '), project: t.project });
  };

  const handleSave = async () => {
    const tagsArray = form.tags.split(',').map(t => t.trim()).filter(Boolean);
    if (editingId) {
      await onEdit(editingId, { name: form.name, content: form.content, doc_type: form.doc_type, tags: tagsArray, project: form.project || 'General' });
    } else {
      await onAdd(form.name, form.content, form.doc_type, tagsArray, form.project || 'General');
    }
    setEditingId(null);
    setShowNewForm(false);
    resetForm();
  };

  if (!isOpen) return null;

  const showForm = editingId !== null || showNewForm;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-vault-panel rounded-2xl w-full max-w-xl border border-vault-border shadow-2xl max-h-[85vh] flex flex-col animate-scale-in">
        <div className="flex items-center justify-between px-5 py-4 border-b border-vault-border flex-shrink-0">
          <h2 className="text-sm font-semibold text-gray-100">Templates</h2>
          <div className="flex items-center gap-2">
            {!showForm && (
              <button onClick={() => { setEditingId(null); setShowNewForm(true); resetForm(); }} className="btn-primary text-xs py-1.5 px-3">
                <Plus size={13} /> New
              </button>
            )}
            <button onClick={onClose} className="btn-ghost p-1"><X size={15} /></button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Form */}
          {showForm && (
            <div className="bg-vault-subtle border border-vault-border rounded-xl p-4 space-y-3">
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
                {editingId ? 'Edit Template' : 'New Template'}
              </div>
              <input type="text" placeholder="Template name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={INPUT_CLS} autoFocus />
              <div className="flex gap-2">
                <select value={form.doc_type} onChange={(e) => setForm({ ...form, doc_type: e.target.value as any })} className={SELECT_CLS}>
                  <option value="NOTE">Note</option>
                  <option value="SNIPPET">Snippet</option>
                  <option value="JOURNAL">Journal</option>
                </select>
                <input type="text" placeholder="Project (optional)" value={form.project} onChange={(e) => setForm({ ...form, project: e.target.value })} className={INPUT_CLS} />
              </div>
              <input type="text" placeholder="Tags (comma separated)" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} className={INPUT_CLS} />
              <textarea
                rows={5}
                placeholder={'Template content (Markdown)\n\nSupports: {{date}}, {{time}}, {{project}}'}
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                className={`${INPUT_CLS} font-mono resize-none`}
              />
              <div className="flex gap-2 pt-1">
                <button onClick={handleSave} disabled={!form.name.trim()} className="btn-primary text-xs py-1.5 px-4 disabled:opacity-40">
                  {editingId ? 'Update' : 'Create'} Template
                </button>
                <button onClick={() => { setEditingId(null); setShowNewForm(false); resetForm(); }} className="text-xs text-gray-500 hover:text-gray-300 px-3 py-1.5 transition-colors">
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Template List */}
          {templates.length === 0 && !showForm ? (
            <div className="text-center py-12">
              <FileText size={32} className="mx-auto text-gray-700 mb-3" />
              <div className="text-sm text-gray-500">No templates yet</div>
              <div className="text-xs text-gray-700 mt-1">Create one to speed up your workflow</div>
            </div>
          ) : (
            <div className="space-y-1.5">
              {templates.map(template => (
                <div key={template.id} className={`flex items-center justify-between p-3 rounded-xl border transition-colors ${editingId === template.id ? 'border-vault-accent/40 bg-vault-accent/5' : 'border-vault-border hover:border-vault-border2 hover:bg-vault-subtle'}`}>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex-shrink-0">{DOC_TYPE_ICONS[template.doc_type]}</span>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-gray-200 truncate">{template.name}</div>
                      <div className="text-[10px] text-gray-600 mt-0.5 flex gap-2">
                        <span>{template.project || 'General'}</span>
                        {template.tags.slice(0, 3).map(t => <span key={t} className="text-vault-accent/60">#{t}</span>)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button onClick={() => handleEditStart(template)} className="btn-ghost p-1.5" title="Edit"><Edit2 size={13} /></button>
                    {confirmDeleteId === template.id ? (
                      <>
                        <button onClick={() => { onDelete(template.id); setConfirmDeleteId(null); }} className="text-xs text-red-400 hover:text-red-300 px-2">Delete?</button>
                        <button onClick={() => setConfirmDeleteId(null)} className="text-xs text-gray-600 hover:text-gray-400 px-1">Cancel</button>
                      </>
                    ) : (
                      <button onClick={() => setConfirmDeleteId(template.id)} className="btn-ghost p-1.5 hover:text-red-400 hover:bg-red-400/5" title="Delete"><Trash2 size={13} /></button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
