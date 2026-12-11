import { useEffect, useRef, useState } from 'react';
import { Maximize2, BarChart3, EyeOff } from 'lucide-react';
import { Document } from '../types';
import { useGraphStats } from '../hooks/useGraphStats';

export function KnowledgeGraph({ documents, onSelectNode }: { documents: Document[]; onSelectNode: (doc: Document) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 });
  const [isPanning, setIsPanning] = useState(false);
  const panStart = useRef({ x: 0, y: 0, startX: 0, startY: 0 });
  const nodePositions = useRef<{ x: number; y: number }[]>([]);
  const lastDocIdsRef = useRef<string>('');
  const [showStats, setShowStats] = useState(() => {
    const stored = localStorage.getItem('devvault-graph-stats-visible');
    return stored === null ? true : stored === 'true';
  });

  const stats = useGraphStats(documents);

  // Toggle stats visibility and persist
  const toggleStats = () => {
    const newValue = !showStats;
    setShowStats(newValue);
    localStorage.setItem('devvault-graph-stats-visible', String(newValue));
  };

  // Generate stable node positions based on document IDs (deterministic)
  const generateStablePositions = (docs: Document[], width: number, height: number) => {
    const count = docs.length;
    if (count === 0) return [];
    const positions: { x: number; y: number }[] = [];
    const phi = (1 + Math.sqrt(5)) / 2;
    for (let i = 0; i < count; i++) {
      const idHash = docs[i].id.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
      const angle = 2 * Math.PI * ((i * phi) % 1);
      const radius = Math.min(width, height) * 0.4 * (0.5 + (idHash % 100) / 200);
      const x = width / 2 + Math.cos(angle) * radius;
      const y = height / 2 + Math.sin(angle) * radius;
      positions.push({ x: Math.min(width - 40, Math.max(40, x)), y: Math.min(height - 40, Math.max(40, y)) });
    }
    return positions;
  };

  // Regenerate positions only when document IDs change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || documents.length === 0) return;
    const currentIds = documents.map(d => d.id).join(',');
    if (currentIds !== lastDocIdsRef.current) {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width > 0 && height > 0) {
        nodePositions.current = generateStablePositions(documents, width, height);
        lastDocIdsRef.current = currentIds;
      }
    }
  }, [documents]);

  const resetView = () => setTransform({ x: 0, y: 0, scale: 1 });

  // Drawing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || documents.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    canvas.width = w;
    canvas.height = h;

    if (nodePositions.current.length !== documents.length) {
      nodePositions.current = generateStablePositions(documents, w, h);
    }

    ctx.save();
    ctx.clearRect(0, 0, w, h);
    ctx.translate(transform.x, transform.y);
    ctx.scale(transform.scale, transform.scale);
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, w / transform.scale, h / transform.scale);

    // Draw edges
    documents.forEach((doc, i) => {
      if (doc.connections) {
        doc.connections.forEach(targetId => {
          const j = documents.findIndex(d => d.id === targetId);
          if (j !== -1) {
            ctx.beginPath();
            ctx.moveTo(nodePositions.current[i].x, nodePositions.current[i].y);
            ctx.lineTo(nodePositions.current[j].x, nodePositions.current[j].y);
            ctx.strokeStyle = '#4b5563';
            ctx.lineWidth = 2 / transform.scale;
            ctx.stroke();
          }
        });
      }
    });

    // Draw nodes
    documents.forEach((doc, i) => {
      ctx.beginPath();
      ctx.arc(nodePositions.current[i].x, nodePositions.current[i].y, 16 / transform.scale, 0, 2 * Math.PI);
      ctx.fillStyle = doc.doc_type === 'NOTE' ? '#3b82f6' : doc.doc_type === 'SNIPPET' ? '#10b981' : '#f59e0b';
      ctx.fill();
      ctx.fillStyle = 'white';
      ctx.font = `${12 / transform.scale}px sans-serif`;
      ctx.fillText(doc.title || '?', nodePositions.current[i].x - 12 / transform.scale, nodePositions.current[i].y - 12 / transform.scale);
    });

    ctx.restore();
  }, [documents, transform]);

  // Zoom
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      const delta = e.deltaY > 0 ? 0.9 : 1.1;
      const newScale = Math.min(5, Math.max(0.2, transform.scale * delta));
      if (newScale === transform.scale) return;
      const newX = mouseX - (mouseX - transform.x) * (newScale / transform.scale);
      const newY = mouseY - (mouseY - transform.y) * (newScale / transform.scale);
      setTransform({ x: newX, y: newY, scale: newScale });
    };
    canvas.addEventListener('wheel', handleWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', handleWheel);
  }, [transform]);

  // Pan
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onMouseDown = (e: MouseEvent) => {
      setIsPanning(true);
      panStart.current = { x: e.clientX, y: e.clientY, startX: transform.x, startY: transform.y };
      canvas.style.cursor = 'grabbing';
    };
    const onMouseMove = (e: MouseEvent) => {
      if (!isPanning) return;
      const dx = e.clientX - panStart.current.x;
      const dy = e.clientY - panStart.current.y;
      setTransform({ ...transform, x: panStart.current.startX + dx, y: panStart.current.startY + dy });
    };
    const onMouseUp = () => {
      setIsPanning(false);
      canvas.style.cursor = 'grab';
    };
    canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    canvas.style.cursor = 'grab';
    return () => {
      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [isPanning, transform]);

  // Click detection
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onClick = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const mouseX = (e.clientX - rect.left - transform.x) / transform.scale;
      const mouseY = (e.clientY - rect.top - transform.y) / transform.scale;
      for (let i = 0; i < nodePositions.current.length; i++) {
        const dx = mouseX - nodePositions.current[i].x;
        const dy = mouseY - nodePositions.current[i].y;
        const radius = 16 / transform.scale;
        if (Math.hypot(dx, dy) < radius) {
          onSelectNode(documents[i]);
          break;
        }
      }
    };
    canvas.addEventListener('click', onClick);
    return () => canvas.removeEventListener('click', onClick);
  }, [documents, onSelectNode, transform]);

  if (documents.length === 0) {
    return <div className="flex-1 flex items-center justify-center text-gray-400">No documents yet.</div>;
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <canvas
        ref={canvasRef}
        style={{ width: '100%', height: '100%', display: 'block' }}
        className="bg-vault-dark"
      />
      {/* Legend (bottom‑right) */}
      <div className="absolute bottom-4 right-4 bg-vault-panel/90 backdrop-blur-sm rounded-md p-2 text-xs border border-vault-border shadow-md z-10">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1"><div className="w-3 h-3 rounded-full bg-blue-500"></div><span className="text-gray-300">Note</span></div>
          <div className="flex items-center gap-1"><div className="w-3 h-3 rounded-full bg-green-500"></div><span className="text-gray-300">Snippet</span></div>
          <div className="flex items-center gap-1"><div className="w-3 h-3 rounded-full bg-amber-500"></div><span className="text-gray-300">Journal</span></div>
        </div>
      </div>
      {/* Reset View button (bottom‑left) */}
      <button
        onClick={resetView}
        className="absolute bottom-4 left-4 bg-vault-panel/90 backdrop-blur-sm rounded-md p-2 text-gray-300 hover:text-vault-accent transition-colors border border-vault-border shadow-md z-10"
        title="Reset View (zoom & pan)"
      >
        <Maximize2 size={16} />
      </button>
      {/* Statistics toggle button (top‑right) */}
      <button
        onClick={toggleStats}
        className="absolute top-4 right-4 bg-vault-panel/90 backdrop-blur-sm rounded-md p-2 text-gray-300 hover:text-vault-accent transition-colors border border-vault-border shadow-md z-10"
        title={showStats ? 'Hide statistics' : 'Show statistics'}
      >
        {showStats ? <EyeOff size={16} /> : <BarChart3 size={16} />}
      </button>
      {/* Statistics card (top‑right, below toggle) */}
      {showStats && (
        <div className="absolute top-14 right-4 w-64 bg-vault-panel/90 backdrop-blur-sm rounded-md p-3 text-xs border border-vault-border shadow-md z-10 pointer-events-auto">
          <div className="font-semibold text-gray-200 mb-2">Graph Statistics</div>
          <div className="space-y-1">
            <div className="flex justify-between"><span className="text-gray-400">Nodes:</span><span>{stats.totalNodes}</span></div>
            <div className="flex justify-between"><span className="text-gray-400">Connections:</span><span>{stats.totalConnections}</span></div>
            <div className="flex justify-between"><span className="text-gray-400">Projects:</span><span>{stats.totalProjects}</span></div>
            <div className="flex justify-between"><span className="text-gray-400">Knowledge Health:</span><span>{stats.knowledgeHealth}%</span></div>
          </div>
          {stats.mostConnected.length > 0 && (
            <div className="mt-2 pt-2 border-t border-vault-border">
              <div className="font-medium text-gray-300 mb-1">Most Connected</div>
              <ul className="space-y-0.5">
                {stats.mostConnected.map(item => (
                  <li key={item.id} className="flex justify-between text-gray-400"><span>{item.title}</span><span>{item.count}</span></li>
                ))}
              </ul>
            </div>
          )}
          {stats.orphanCount > 0 && (
            <div className="mt-2 pt-2 border-t border-vault-border">
              <div className="font-medium text-gray-300 mb-1">Orphan Notes</div>
              <div className="text-gray-400">{stats.orphanCount} note{stats.orphanCount !== 1 ? 's' : ''}</div>
              {stats.orphanExamples.length > 0 && (
                <div className="text-gray-500 text-[11px] mt-0.5">e.g. {stats.orphanExamples.slice(0, 3).join(', ')}{stats.orphanExamples.length > 3 ? '...' : ''}</div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}