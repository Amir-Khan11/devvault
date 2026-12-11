import { useState, useEffect } from 'react';
import { getTemplates, createTemplate, updateTemplate, deleteTemplate } from '../db';
import { Template } from '../types';

export function useTemplates() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTemplates = async () => {
    const data = await getTemplates();
    setTemplates(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  const addTemplate = async (name: string, content: string, doc_type: Template['doc_type'], tags: string[], project: string) => {
    await createTemplate(name, content, doc_type, tags, project);
    await fetchTemplates();
  };

  const editTemplate = async (id: string, updates: Partial<Omit<Template, 'id' | 'created_at'>>) => {
    await updateTemplate(id, updates);
    await fetchTemplates();
  };

  const removeTemplate = async (id: string) => {
    await deleteTemplate(id);
    await fetchTemplates();
  };

  return { templates, loading, addTemplate, editTemplate, removeTemplate, fetchTemplates };
}