import { useState, useCallback } from 'react';

export interface Thought {
  id: string;
  text: string;
  keywords: string;
  groupId: string | null;
}

export interface Group {
  id: string;
  name: string;
}

export function useThoughts() {
  const [thoughts, setThoughts] = useState<Thought[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);

  const addThought = useCallback((text: string) => {
    if (!text.trim()) return;
    const newThought: Thought = {
      id: crypto.randomUUID(),
      text: text.trim(),
      keywords: '',
      groupId: null
    };
    setThoughts((prev) => [...prev, newThought]);
  }, []);

  const removeThought = useCallback((id: string) => {
    setThoughts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const updateKeywords = useCallback((id: string, keywords: string) => {
    setThoughts((prev) =>
    prev.map((t) => t.id === id ? { ...t, keywords } : t)
    );
  }, []);

  const addGroup = useCallback((name: string) => {
    if (!name.trim()) return;
    const newGroup: Group = {
      id: crypto.randomUUID(),
      name: name.trim()
    };
    setGroups((prev) => [...prev, newGroup]);
  }, []);

  const moveToGroup = useCallback(
    (thoughtId: string, groupId: string | null) => {
      setThoughts((prev) =>
      prev.map((t) => t.id === thoughtId ? { ...t, groupId } : t)
      );
    },
    []
  );

  return {
    thoughts,
    groups,
    addThought,
    removeThought,
    updateKeywords,
    addGroup,
    moveToGroup
  };
}