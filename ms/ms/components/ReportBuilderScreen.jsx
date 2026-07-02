import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { useNavigate } from 'react-router-dom';

const DATA_SOURCES = [
  { id: 'tasks', label: 'Tasks', icon: '📋' },
  { id: 'projects', label: 'Projects', icon: '🚀' },
  { id: 'invoices', label: 'Invoices', icon: '🧾' },
  { id: 'finance', label: 'Finance Transactions', icon: '🏦' },
];

export default function ReportBuilderScreen() {
  const { tasks, projects, invoices, finance, users } = useData();
  const navigate = useNavigate();
  const onBack = () => navigate(-1);
  const [source, setSource] = useState('tasks');
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    status: 'All',
    entityId: 'All'
  });

  const sourceData = useMemo(() => {
    switch (source) {
      case 'tasks': return tasks;
      case 'projects': return projects;
      case 'invoices': return invoices;
      case 'finance': return finance;
      default: return [];
    }
  }, [source, tasks, projects, invoices, finance]);

  const statuses = useMemo(() => {
    const s = new Set(['All']);
    sourceData.forEach(item => {
      if (item.status) s.add(item.status);
    });
    return Array.from(s);
  }, [sourceData]);

  const entities = useMemo(() => {
    if (source === 'tasks' || source === 'finance') {
        return users.filter(u => u.role !== 'client');
    }
    if (source === 'projects' || source === 'invoices') {
        return users.filter(u => u.role === 'client');
    }
    return [];
  }, [source, users]);

  const filteredData = useMemo(() => {
    return sourceData.filter(item => {
      const date = item.createdAt || item.date || item.dueDate || item.deadline;
      const itemDate = date ? new Date(date).toISOString().split('T')[0] : null;
      
      const dateMatch = (!filters.startDate || (itemDate && itemDate >= filters.startDate)) &&
                        (!filters.endDate || (itemDate && itemDate <= filters.endDate));
      
      const statusMatch = filters.status === 'All' || item.status === filters.status;
      
      const entityMatch = filters.entityId === 'All' || 
                          item.assignedTo === filters.entityId || 
                          item.userId === filters.entityId || 
                          item.clientId === filters.entityId ||
                          item.customerId === filters.entityId;

      return dateMatch && statusMatch && entityMatch;
    });
  }, [sourceData, filters]);

  const columns = useMemo(() => {
    if (source === 'tasks') return ['title', 'status', 'priority', 'assignedTo', 'deadline'];
    if (source === 'projects') return ['title', 'status', 'progress', 'client', 'deadline'];
    if (source === 'invoices') return ['invoiceNumber', 'status', 'clientName', 'amount', 'dueDate'];
    if (source === 'finance') return ['description', 'category', 'type', 'amount', 'date'];
    return [];
  }, [source]);

  const exportToCSV = () => {
    const headers = columns.join(',');
    const rows = filteredData.map(item => 
      columns.map(col => {
        let val = item[col];
        if (col === 'assignedTo' || col === 'clientId' || col === 'userId') {
            val = users.find(u => u.id === val)?.name || val;
        }
        return `"${val || ''}"`;
      }).join(',')
    );
    const csvContent = [headers, ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `QMEX_Report_${source}_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div style={{ padding: '32px', maxWidth: '1400px', margin: '0 auto', width: '100%', animation: 'fadeIn 0.5s ease-out' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div>
          <h1 style={{ fontSize: '32px', fontWeight: 900, letterSpacing: '-0.05em', margin: 0, color: 'var(--text)' }}>Custom Report Builder</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '8px', fontSize: '15px' }}>Generate and export tailored data views of your workspace</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
            <button 
                onClick={exportToCSV}
                className="btn-premium"
                style={{ padding: '12px 24px', background: 'var(--accent-gradient)', border: 'none', color: '#000', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}
            >
                📥 Export CSV
            </button>
            <button 
                onClick={onBack}
                className="btn-premium"
                style={{ padding: '12px 24px', background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text)' }}
            >
                Back
            </button>
        </div>
      </div>

      {/* Control Panel */}
      <div className="glass-card" style={{ padding: '32px', borderRadius: '32px', border: '1px solid var(--border)', background: 'var(--glass)', marginBottom: '32px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '24px' }}>
          
          <div>
            <label style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '8px', display: 'block' }}>Data Source</label>
            <select 
              value={source} 
              onChange={(e) => { setSource(e.target.value); setFilters({...filters, status: 'All', entityId: 'All'}); }}
              style={{ width: '100%', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '14px', padding: '14px', color: 'var(--text)', outline: 'none' }}
            >
              {DATA_SOURCES.map(ds => <option key={ds.id} value={ds.id}>{ds.icon} {ds.label}</option>)}
            </select>
          </div>

          <div>
            <label style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '8px', display: 'block' }}>Start Date</label>
            <input 
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters({...filters, startDate: e.target.value})}
              style={{ width: '100%', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '14px', padding: '14px', color: 'var(--text)', outline: 'none' }}
            />
          </div>

          <div>
            <label style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '8px', display: 'block' }}>End Date</label>
            <input 
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters({...filters, endDate: e.target.value})}
              style={{ width: '100%', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '14px', padding: '14px', color: 'var(--text)', outline: 'none' }}
            />
          </div>

          <div>
            <label style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '8px', display: 'block' }}>Status</label>
            <select 
              value={filters.status}
              onChange={(e) => setFilters({...filters, status: e.target.value})}
              style={{ width: '100%', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '14px', padding: '14px', color: 'var(--text)', outline: 'none' }}
            >
              {statuses.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div>
            <label style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '8px', display: 'block' }}>Related To</label>
            <select 
              value={filters.entityId}
              onChange={(e) => setFilters({...filters, entityId: e.target.value})}
              style={{ width: '100%', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '14px', padding: '14px', color: 'var(--text)', outline: 'none' }}
            >
              <option value="All">All Entities</option>
              {entities.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </div>

        </div>
      </div>

      {/* Results Table */}
      <div className="glass-card" style={{ padding: 0, borderRadius: '32px', border: '1px solid var(--border)', background: 'var(--glass)', overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                {columns.map(col => (
                  <th key={col} style={{ padding: '20px 24px', textAlign: 'left', background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border)', fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    {col.replace(/([A-Z])/g, ' $1')}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredData.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} style={{ padding: '80px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    No data found matching current filters.
                  </td>
                </tr>
              ) : (
                filteredData.map((item, idx) => (
                  <tr key={item.id || idx} style={{ borderBottom: idx === filteredData.length -1 ? 'none' : '1px solid var(--border)', transition: 'background 0.2s' }} onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.01)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                    {columns.map(col => {
                      let val = item[col];
                      if (col === 'assignedTo' || col === 'clientId' || col === 'userId') {
                        val = users.find(u => u.id === val)?.name || val;
                      }
                      return (
                        <td key={col} style={{ padding: '16px 24px', fontSize: '14px', color: 'var(--text)', fontWeight: 600 }}>
                          {col === 'status' ? (
                            <span style={{ 
                                padding: '4px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 800, textTransform: 'uppercase',
                                background: val === 'completed' || val === 'done' || val === 'Approved' ? 'rgba(34, 197, 94, 0.1)' : 'rgba(255,255,255,0.05)',
                                color: val === 'completed' || val === 'done' || val === 'Approved' ? '#22c55e' : 'var(--text-muted)'
                            }}>
                                {val}
                            </span>
                          ) : (
                            val?.toString() || '--'
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Footer Info */}
      <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--text-muted)', fontSize: '13px', fontWeight: 600 }}>
        <div>Showing {filteredData.length} records from {DATA_SOURCES.find(d => d.id === source).label}</div>
        <div>Generated on {new Date().toLocaleString()}</div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .btn-premium:hover {
            transform: translateY(-2px);
            filter: brightness(1.1);
        }
      `}</style>

    </div>
  );
}
