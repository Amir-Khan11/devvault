import { useDashboardStats } from '../hooks/useDashboardStats';
import { Document } from '../types';
import { FileText, Code, BookOpen, Hash, FolderKanban, Network, Zap, TrendingUp, AlertCircle } from 'lucide-react';

interface DashboardViewProps {
  documents: Document[];
}

function StatCard({ label, value, icon, color = 'text-gray-100', sub }: { label: string; value: string | number; icon: React.ReactNode; color?: string; sub?: string }) {
  return (
    <div className="bg-vault-panel border border-vault-border rounded-xl p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-500">{label}</span>
        <span className="text-gray-600">{icon}</span>
      </div>
      <div className={`text-3xl font-bold ${color}`}>{value}</div>
      {sub && <div className="text-xs text-gray-600">{sub}</div>}
    </div>
  );
}

function MiniBar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="text-gray-400 w-28 truncate text-xs">{label}</span>
      <div className="flex-1 h-1.5 bg-vault-subtle rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-gray-600 text-xs w-5 text-right">{value}</span>
    </div>
  );
}

export function DashboardView({ documents }: DashboardViewProps) {
  const stats = useDashboardStats(documents);
  const maxTagCount = stats.topTags[0]?.count || 1;
  const maxProjCount = stats.topProjects[0]?.count || 1;

  return (
    <div className="flex-1 overflow-y-auto p-8 bg-vault-dark">
      <div className="max-w-5xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-100">Analytics</h1>
          <p className="text-sm text-gray-500 mt-1">An overview of your knowledge vault</p>
        </div>

        {/* Overview Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard label="Total Documents" value={stats.totalDocuments} icon={<FileText size={16} />} />
          <StatCard label="Notes" value={stats.totalNotes} icon={<FileText size={16} />} color="text-vault-note" />
          <StatCard label="Snippets" value={stats.totalSnippets} icon={<Code size={16} />} color="text-vault-snippet" />
          <StatCard label="Journals" value={stats.totalJournals} icon={<BookOpen size={16} />} color="text-vault-journal" />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard label="Projects" value={stats.totalProjects} icon={<FolderKanban size={16} />} />
          <StatCard label="Tags" value={stats.totalTags} icon={<Hash size={16} />} />
          <StatCard label="Connections" value={stats.totalConnections} icon={<Network size={16} />} />
          <StatCard
            label="Knowledge Health"
            value={`${stats.knowledgeHealth}%`}
            icon={<Zap size={16} />}
            color={stats.knowledgeHealth >= 70 ? 'text-green-400' : stats.knowledgeHealth >= 40 ? 'text-amber-400' : 'text-red-400'}
            sub="Connectivity score"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          {/* Activity */}
          <div className="bg-vault-panel border border-vault-border rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp size={15} className="text-vault-accent" />
              <h2 className="text-sm font-semibold text-gray-200">Last 7 Days</h2>
            </div>
            <div className="space-y-4">
              <div>
                <div className="text-xs text-gray-500 mb-1">Created</div>
                <div className="text-2xl font-bold text-gray-100">{stats.createdLast7Days}</div>
              </div>
              <div>
                <div className="text-xs text-gray-500 mb-1">Updated</div>
                <div className="text-2xl font-bold text-gray-100">{stats.updatedLast7Days}</div>
              </div>
              <div>
                <div className="text-xs text-gray-500 mb-1">Active Days</div>
                <div className="text-2xl font-bold text-gray-100">{stats.activeDaysLast7Days} / 7</div>
              </div>
            </div>
          </div>

          {/* Top Tags */}
          <div className="bg-vault-panel border border-vault-border rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <Hash size={15} className="text-vault-accent" />
              <h2 className="text-sm font-semibold text-gray-200">Top Tags</h2>
            </div>
            {stats.topTags.length === 0 ? (
              <p className="text-xs text-gray-600">No tags yet.</p>
            ) : (
              <div className="space-y-2.5">
                {stats.topTags.slice(0, 7).map(({ tag, count }) => (
                  <MiniBar key={tag} label={`#${tag}`} value={count} max={maxTagCount} color="bg-vault-accent" />
                ))}
              </div>
            )}
          </div>

          {/* Top Projects */}
          <div className="bg-vault-panel border border-vault-border rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <FolderKanban size={15} className="text-vault-accent" />
              <h2 className="text-sm font-semibold text-gray-200">Top Projects</h2>
            </div>
            {stats.topProjects.length === 0 ? (
              <p className="text-xs text-gray-600">No projects yet.</p>
            ) : (
              <div className="space-y-2.5">
                {stats.topProjects.slice(0, 7).map(({ project, count }) => (
                  <MiniBar key={project} label={project} value={count} max={maxProjCount} color="bg-green-500" />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Graph insights */}
        <div className="bg-vault-panel border border-vault-border rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Network size={15} className="text-vault-accent" />
            <h2 className="text-sm font-semibold text-gray-200">Knowledge Graph</h2>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <div className="text-xs text-gray-500 mb-1">Nodes</div>
              <div className="text-2xl font-bold text-gray-100">{stats.totalNodes}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500 mb-1">Connections</div>
              <div className="text-2xl font-bold text-gray-100">{stats.totalConnections}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500 mb-1">Orphan Nodes</div>
              <div className={`text-2xl font-bold ${stats.orphanCount > 0 ? 'text-amber-400' : 'text-green-400'}`}>{stats.orphanCount}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500 mb-1">Most Connected</div>
              <div className="text-sm text-gray-300 mt-1 space-y-1">
                {stats.mostConnected.slice(0, 3).map(item => (
                  <div key={item.id} className="flex justify-between text-xs">
                    <span className="truncate max-w-[80%] text-gray-400">{item.title}</span>
                    <span className="text-gray-600">{item.count}</span>
                  </div>
                ))}
                {stats.mostConnected.length === 0 && <span className="text-xs text-gray-600">None yet</span>}
              </div>
            </div>
          </div>
          {stats.orphanCount > 5 && (
            <div className="mt-4 flex items-center gap-2 text-xs text-amber-500 bg-amber-500/5 border border-amber-500/20 rounded-lg px-3 py-2">
              <AlertCircle size={13} />
              {stats.orphanCount} unconnected documents — consider linking related notes for a richer graph.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
