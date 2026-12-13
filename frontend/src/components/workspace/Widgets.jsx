import { useState } from 'react'
import { ArrowUpRight, Search, LockKeyhole } from 'lucide-react'
import { ActionDialog, Dialog } from './Dialogs'

export function Notice({ onClose }) {
  return (
    <Dialog title="Action status" onClose={onClose}>
      <span className="ws-modal-icon">
        <LockKeyhole size={22} />
      </span>
      <p>Unable to complete this action. Please verify your session and backend connection.</p>
      <button className="button primary" onClick={onClose}>
        Got it
      </button>
    </Dialog>
  )
}

export function DetailsDialog({ row, columns, onClose }) {
  return (
    <Dialog title={String(row[0] || 'Record details')} onClose={onClose}>
      <div className="eyebrow">RECORD DETAILS</div>
      <div className="ws-detail-list">
        {columns.map((column, i) => (
          <div key={column}>
            <span>{column}</span>
            <strong>{row[i]}</strong>
          </div>
        ))}
      </div>
      <button className="button secondary" onClick={onClose}>
        Close
      </button>
    </Dialog>
  )
}

export function Metrics({ items }) {
  return (
    <div className="ws-metrics">
      {items.map(([title, value, subtitle], i) => (
        <div className="ws-metric" key={title}>
          <span className="ws-metric-top">
            <span>{title}</span>
            <span className={`ws-metric-symbol tone-${i}`}>
              <ArrowUpRight size={17} />
            </span>
          </span>
          <strong>{value}</strong>
          <small>{subtitle}</small>
        </div>
      ))}
    </div>
  )
}

export function Status({ value }) {
  const key = String(value).toLowerCase()
  const tone = [
    'active',
    'published',
    'confirmed',
    'paid',
    'contact verified',
    'approved',
    'accepted',
    'selected',
    'completed',
    'read',
    'checked_out',
  ].includes(key)
    ? 'good'
    : ['shortlisted', 'scheduled', 'interview', 'interview_scheduled', 'in review', 'under_review', 'pending confirmation', 'in_progress'].includes(key)
      ? 'blue'
      : 'muted'
  const display = key === 'accepted' ? 'selected' : value
  return <span className={`ws-status ${tone}`}>{display}</span>
}

export function Table({ table, onUnavailable, createAction }) {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)
  const [action, setAction] = useState(null)
  const rows = (table?.rows || []).filter(row =>
    row.some(value => String(value).toLowerCase().includes(query.toLowerCase()))
  )
  return (
    <div className="ws-panel">
      <div className="ws-panel-heading">
        <div>
          <h2>Records</h2>
          <p>Live records from your account.</p>
        </div>
        {createAction && (
          <button className="button secondary" onClick={() => setAction({ name: createAction })}>
            {createAction}
          </button>
        )}
        <label className="ws-table-search">
          <Search size={16} />
          <span className="sr-only">Search records</span>
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search records" />
        </label>
      </div>
      <div className="ws-table-scroll">
        <table>
          <thead>
            <tr>
              {table.columns.map(column => (
                <th key={column}>{column}</th>
              ))}
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={`${row[0]}-${index}`}>
                {row.map((value, i) => (
                  <td key={`${i}-${value}`}>
                    {table.columns[i] === 'Status' || table.columns[i] === 'Verification' ? (
                      <Status value={value} />
                    ) : (
                      value
                    )}
                  </td>
                ))}
                <td>
                  <div className="ws-row-actions">
                    <button onClick={() => setSelected(row)}>View</button>
                    {(table.actions || [])
                      .filter(a => !a.toLowerCase().startsWith('view'))
                      .map(a => (
                        <button key={a} onClick={() => setAction({ name: a, record: row[0] })}>
                          {a}
                        </button>
                      ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length && (
        <div className="ws-empty">
          <Search size={24} />
          <strong>No records found</strong>
          <p>{query ? 'Try another search term.' : 'No records have been created yet.'}</p>
        </div>
      )}
      {selected && <DetailsDialog row={selected} columns={table.columns} onClose={() => setSelected(null)} />}
      {action && (
        <ActionDialog
          action={action.name}
          record={action.record}
          onClose={() => setAction(null)}
          onUnavailable={onUnavailable}
        />
      )}
    </div>
  )
}

export function BackendBanner() {
  return null
}

export function EmptyCard({ title, text, children }) {
  return (
    <div className="ws-panel ws-empty">
      <span className="ws-empty-icon">
        <Search size={22} />
      </span>
      <strong>{title}</strong>
      <p>{text}</p>
      {children}
    </div>
  )
}
