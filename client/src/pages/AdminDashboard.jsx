import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  UsersRound, Droplets, ClipboardList, Clock3, CircleCheck, Flag, ShieldCheck,
  Search, Download, CheckCircle2, Trash2, ArrowUpRight, UserCog, Mail, MailCheck,
  MessageSquare, Quote, AlertCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Loading, { EmptyState } from '../components/Loading';
import Pagination from '../components/Pagination';
import { StatusBadge, VerificationBadge, EmergencyBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { adminApi, api } from '../services/api';
import { formatDate, relativeTime, initials } from '../utils/format';

const tabs = [
  { key: 'overview', label: 'Overview', icon: ShieldCheck },
  { key: 'donors', label: 'Donors', icon: Droplets },
  { key: 'users', label: 'Users', icon: UsersRound },
  { key: 'requests', label: 'Blood requests', icon: ClipboardList },
  { key: 'messages', label: 'Messages', icon: Mail },
  { key: 'testimonials', label: 'Testimonials', icon: MessageSquare },
  { key: 'reports', label: 'Reports', icon: ArrowUpRight },
];

const requestStatuses = ['pending', 'contacted', 'fulfilled', 'cancelled', 'flagged'];
const testimonialStatuses = ['pending', 'approved', 'rejected'];

export default function AdminDashboard() {
  const [params, setParams] = useSearchParams();
  const reduced = useReducedMotion();
  const tabParam = params.get('tab');
  const tab = tabs.some((t) => t.key === tabParam) ? tabParam : 'overview';
  const { user } = useAuth();

  const [dashboard, setDashboard] = useState(null);
  const [rows, setRows] = useState({ results: [], pagination: { page: 1, pages: 1, total: 0 } });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [exporting, setExporting] = useState('');
  const [rowsError, setRowsError] = useState('');

  const setTab = (key) => {
    setParams(key === 'overview' ? {} : { tab: key });
    setPage(1);
    setSearch('');
    setStatusFilter('');
  };

  const loadDashboard = useCallback(async () => {
    try {
      const { data } = await adminApi.dashboard();
      setDashboard(data);
    } catch (error) {
      toast.error(error.message);
    }
  }, []);

  const loadRows = useCallback(async () => {
    if (tab === 'overview') return;
    setLoading(true);
    setRowsError('');
    try {
      const query = { page, limit: 10 };
      if (search.trim()) query.search = search.trim();
      if (statusFilter) {
        if (tab === 'requests') query.status = statusFilter;
        if (tab === 'donors') query.verificationStatus = statusFilter;
        if (tab === 'users') query.role = statusFilter;
        if (tab === 'messages') query.isRead = statusFilter;
        if (tab === 'testimonials') query.status = statusFilter;
      }
      const { data } = tab === 'donors'
        ? await adminApi.donors(query)
        : tab === 'users'
          ? await adminApi.users(query)
          : tab === 'messages'
            ? await adminApi.messages(query)
            : tab === 'testimonials'
              ? await adminApi.testimonials(query)
              : await adminApi.requests(query);
      setRows(data);
    } catch (error) {
      setRowsError(error.message);
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  }, [tab, page, search, statusFilter]);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);
  useEffect(() => { loadRows(); }, [loadRows]);

  const verifyDonor = async (id, status) => {
    try {
      await adminApi.verifyDonor(id, status);
      toast.success(`Donor ${status} successfully.`);
      await Promise.all([loadRows(), loadDashboard()]);
    } catch (error) {
      toast.error(error.message);
    }
  };

  const updateUser = async (id, patch) => {
    try {
      await adminApi.updateUser(id, patch);
      toast.success('User updated.');
      await Promise.all([loadRows(), loadDashboard()]);
    } catch (error) {
      toast.error(error.message);
    }
  };

  const deleteUser = async (id) => {
    if (!window.confirm('Delete this user and all associated donor/request records? This cannot be undone.')) return;
    try {
      await adminApi.deleteUser(id);
      toast.success('User removed.');
      await Promise.all([loadRows(), loadDashboard()]);
    } catch (error) {
      toast.error(error.message);
    }
  };

  const changeRequestStatus = async (id, status) => {
    try {
      await api.patch(`/admin/requests/${id}/status`, { status });
      toast.success(`Request marked ${status}.`);
      await Promise.all([loadRows(), loadDashboard()]);
    } catch (error) {
      toast.error(error.message);
    }
  };

  const markRead = async (id) => {
    try {
      await adminApi.markMessageRead(id);
      toast.success('Message marked as read.');
      await Promise.all([loadRows(), loadDashboard()]);
    } catch (error) {
      toast.error(error.message);
    }
  };

  const moderateTestimonial = async (id, status) => {
    try {
      await adminApi.updateTestimonial(id, status);
      toast.success(`Story ${status} successfully.`);
      await Promise.all([loadRows(), loadDashboard()]);
    } catch (error) {
      toast.error(error.message);
    }
  };

  const downloadCsv = async (type) => {
    setExporting(type);
    try {
      const response = await api.get(adminApi.exportUrl(type), { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.download = `bloodbridge-${type}-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      window.URL.revokeObjectURL(url);
      toast.success(`${type} export downloaded.`);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setExporting('');
    }
  };

  const stats = dashboard?.stats;
  const metrics = [
    { label: 'Registered users', value: stats?.totalUsers, icon: UsersRound, tone: '' },
    { label: 'Total donors', value: stats?.totalDonors, icon: Droplets, tone: 'green' },
    { label: 'Blood requests', value: stats?.totalRequests, icon: ClipboardList, tone: 'blue' },
    { label: 'Pending requests', value: stats?.pendingRequests, icon: Clock3, tone: 'amber' },
    { label: 'Completed', value: stats?.fulfilledRequests, icon: CircleCheck, tone: 'green' },
    { label: 'Flagged', value: stats?.flaggedRequests, icon: Flag, tone: 'amber' },
    { label: 'Unread messages', value: stats?.unreadMessages, icon: Mail, tone: 'blue' },
    { label: 'Pending stories', value: stats?.pendingTestimonials, icon: Quote, tone: 'amber' },
  ];

  return (
    <div className="dash-shell">
      <div className="container" style={{ padding: 0 }}>
        <div className="dash-layout">
          <aside className="dash-sidebar">
            <div className="dash-side-title">Administration</div>
            <nav className="dash-side-nav" aria-label="Admin sections">
              {tabs.map(({ key, label, icon: Icon }) => (
                <button key={key} className={`dash-nav-item${tab === key ? ' active' : ''}`} onClick={() => setTab(key)}>
                  <Icon size={17} /> {label}
                  {key === 'messages' && stats?.unreadMessages > 0 && (
                    <span className="badge-count">{stats.unreadMessages}</span>
                  )}
                  {key === 'testimonials' && stats?.pendingTestimonials > 0 && (
                    <span className="badge-count">{stats.pendingTestimonials}</span>
                  )}
                </button>
              ))}
            </nav>
            <div className="dash-side-title">Account</div>
            <div className="aside-card" style={{ padding: 14, fontSize: 12 }}>
              Signed in as<br /><strong>{user?.name}</strong><br />
              <span className="text-muted">{user?.email}</span>
            </div>
          </aside>

          <main className="dash-main">
            <div className="dash-head">
              <div>
                <h1>Admin console</h1>
                <p>Platform overview, moderation and management tools.</p>
              </div>
              <div className="dash-actions">
                {['users', 'donors', 'requests'].includes(tab) && (
                  <button className="btn btn-ghost btn-sm" onClick={() => downloadCsv(tab)} disabled={Boolean(exporting)}>
                    <Download size={15} /> {exporting === tab ? 'Exporting...' : 'Export CSV'}
                  </button>
                )}
              </div>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={tab}
                initial={reduced ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? { opacity: 1 } : { opacity: 0, y: -6 }}
                transition={{ duration: reduced ? 0 : 0.22, ease: 'easeOut' }}
              >
            {tab === 'overview' && (
              <>
                {!dashboard ? <Loading text="Loading platform statistics..." /> : (
                  <>
                    <div className="metric-grid metric-grid-admin">
                      {metrics.map((metric, index) => (
                        <motion.div
                          className="metric-card"
                          key={metric.label}
                          initial={reduced ? false : { opacity: 0, y: 14 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: reduced ? 0 : 0.4, delay: reduced ? 0 : index * 0.05, ease: [0.2, 0.8, 0.2, 1] }}
                        >
                          <div className="metric-top"><div className={`metric-icon ${metric.tone}`}><metric.icon size={19} /></div></div>
                          <div className="metric-value">{metric.value ?? 0}</div>
                          <div className="metric-label">{metric.label}</div>
                        </motion.div>
                      ))}
                    </div>

                    <div className="dash-grid">
                      <div className="panel panel-flush">
                        <div className="panel-head"><h3>Recent requests</h3><button className="link-arrow" onClick={() => setTab('requests')}>Manage <ArrowUpRight size={14} /></button></div>
                        <div style={{ padding: 0 }}>
                          <div className="table-scroll">
                            <table className="data-table">
                              <thead><tr><th>ID</th><th>Blood</th><th>City</th><th>Requester</th><th>Status</th></tr></thead>
                              <tbody>
                                {dashboard.recentRequests.map((request) => (
                                  <tr key={request.id}>
                                    <td className="table-primary">{request.requestId}</td>
                                    <td>{request.bloodGroup}</td>
                                    <td>{request.city}</td>
                                    <td>{request.requester}</td>
                                    <td><StatusBadge status={request.status} /></td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>

                      <div>
                        <div className="panel" style={{ marginBottom: 18 }}>
                          <div className="panel-head"><h3>Demand by blood group</h3></div>
                          <div className="panel-body">
                            <div className="bar-list">
                              {dashboard.analytics.demandByBloodGroup.length ? dashboard.analytics.demandByBloodGroup.map((item) => (
                                <div className="bar-row" key={item._id}>
                                  <strong>{item._id}</strong>
                                  <div className="bar-track"><div className="bar-fill" style={{ width: `${Math.min(100, (item.count / Math.max(...dashboard.analytics.demandByBloodGroup.map((g) => g.count))) * 100)}%` }} /></div>
                                  <span>{item.count}</span>
                                </div>
                              )) : <p className="text-muted" style={{ fontSize: 13 }}>No request data yet.</p>}
                            </div>
                          </div>
                        </div>
                        <div className="panel">
                          <div className="panel-head"><h3>Top cities</h3></div>
                          <div className="panel-body">
                            {dashboard.analytics.demandByCity.length ? dashboard.analytics.demandByCity.map((item) => (
                              <div className="bar-row city" key={item._id}>
                                <strong className="bar-city">{item._id}</strong>
                                <div className="bar-track"><div className="bar-fill" style={{ width: `${Math.min(100, (item.count / Math.max(...dashboard.analytics.demandByCity.map((c) => c.count))) * 100)}%` }} /></div>
                                <span>{item.count}</span>
                              </div>
                            )) : <p className="text-muted" style={{ fontSize: 13 }}>No location data yet.</p>}
                          </div>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </>
            )}

            {tab === 'reports' && (
              <>
                {!dashboard ? <Loading /> : (
                  <div className="grid-2">
                    <div className="panel">
                      <div className="panel-head"><h3>Request status breakdown</h3></div>
                      <div className="panel-body">
                        {dashboard.analytics.statusBreakdown.map((item) => (
                          <div className="bar-row" key={item._id} style={{ gridTemplateColumns: '110px 1fr 34px', marginBottom: 14 }}>
                            <strong style={{ color: 'var(--ink)', fontSize: 12.5, textTransform: 'capitalize' }}>{item._id}</strong>
                            <div className="bar-track"><div className="bar-fill" style={{ width: `${(item.count / dashboard.stats.totalRequests) * 100}%` }} /></div>
                            <span>{item.count}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="panel">
                      <div className="panel-head"><h3>Monthly request trend</h3></div>
                      <div className="panel-body">
                        {dashboard.analytics.monthlyRequests.length ? dashboard.analytics.monthlyRequests.map((item) => (
                          <div className="bar-row" key={item._id} style={{ gridTemplateColumns: '70px 1fr 34px', marginBottom: 14 }}>
                            <strong style={{ color: 'var(--ink)', fontSize: 12.5 }}>{item._id}</strong>
                            <div className="bar-track"><div className="bar-fill" style={{ width: `${(item.count / Math.max(...dashboard.analytics.monthlyRequests.map((m) => m.count))) * 100}%` }} /></div>
                            <span>{item.count}</span>
                          </div>
                        )) : <p className="text-muted" style={{ fontSize: 13 }}>No trend data yet.</p>}
                      </div>
                    </div>
                    <div className="panel">
                      <div className="panel-head"><h3>Donor verification</h3></div>
                      <div className="panel-body">
                        <div className="info-list">
                          <div className="info-item"><span>Total donors</span><strong>{stats?.totalDonors}</strong></div>
                          <div className="info-item"><span>Verified</span><strong>{stats?.verifiedDonors}</strong></div>
                          <div className="info-item"><span>Available</span><strong>{stats?.availableDonors}</strong></div>
                          <div className="info-item"><span>Pending review</span><strong>{(stats?.totalDonors || 0) - (stats?.verifiedDonors || 0)}</strong></div>
                        </div>
                      </div>
                    </div>
                    <div className="panel">
                      <div className="panel-head"><h3>Data export</h3></div>
                      <div className="panel-body">
                        <p className="text-muted" style={{ fontSize: 13, marginBottom: 16 }}>
                          Download full datasets for offline analysis. Exports require admin access.
                        </p>
                        <div className="flex gap-8" style={{ flexWrap: 'wrap' }}>
                          {['users', 'donors', 'requests'].map((type) => (
                            <button key={type} className="btn btn-outline btn-sm" onClick={() => downloadCsv(type)} disabled={Boolean(exporting)}>
                              <Download size={14} /> {type}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {!['overview', 'reports'].includes(tab) && (
              <>
                <div className="mini-filter-bar">
                  <div className="input-group" style={{ flex: 1, minWidth: 220 }}>
                    <span className="input-icon"><Search size={16} /></span>
                    <input className="input" placeholder={`Search ${tab}...`} value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
                  </div>
                  <select className="select" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
                    <option value="">All</option>
                    {tab === 'requests' && requestStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
                    {tab === 'donors' && ['pending', 'verified', 'rejected'].map((s) => <option key={s} value={s}>{s}</option>)}
                    {tab === 'users' && ['donor', 'requester', 'admin'].map((s) => <option key={s} value={s}>{s}</option>)}
                    {tab === 'messages' && <><option value="false">Unread</option><option value="true">Read</option></>}
                    {tab === 'testimonials' && testimonialStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>

                {loading ? <Loading text="Loading records..." /> : rowsError ? (
                  <div className="panel panel-flush">
                    <div className="panel-body">
                      <EmptyState
                        title="Couldn't load records"
                        description={rowsError}
                        icon={AlertCircle}
                        action={<button className="btn btn-primary btn-sm" onClick={loadRows}>Try again</button>}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="panel panel-flush">
                    <div className="panel-head">
                      <div>
                        <h3>{tab === 'donors' ? 'Donor profiles' : tab === 'users' ? 'Registered users' : tab === 'messages' ? 'Contact messages' : tab === 'testimonials' ? 'Community stories' : 'Blood requests'}</h3>
                        <p>
                          {rows.pagination.total} records
                          {rows.unreadCount > 0 && tab === 'messages' ? ` · ${rows.unreadCount} unread` : ''}
                          {tab === 'testimonials' && rows.pendingCount > 0 ? ` · ${rows.pendingCount} pending` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="panel-body" style={{ padding: 0 }}>
                      {rows.results.length ? (
                        <>
                          <div className="table-scroll">
                            <table className="data-table">
                              {tab === 'donors' && (
                                <>
                                  <thead><tr><th>Donor</th><th>Blood</th><th>Location</th><th>Availability</th><th>Verification</th><th>Joined</th><th>Actions</th></tr></thead>
                                  <tbody>
                                    {rows.results.map((donor) => (
                                      <tr key={donor._id}>
                                        <td><strong>{donor.userId?.name}</strong><br /><span className="text-muted">{donor.userId?.email}</span></td>
                                        <td className="table-primary">{donor.bloodGroup}</td>
                                        <td>{donor.city}, {donor.state}</td>
                                        <td>{donor.isAvailable ? <span className="pill pill-green"><span className="dot" /> Available</span> : <span className="pill pill-grey"><span className="dot" /> Unavailable</span>}</td>
                                        <td><VerificationBadge status={donor.verificationStatus} /></td>
                                        <td>{formatDate(donor.createdAt)}</td>
                                        <td>
                                          <div className="table-actions">
                                            {donor.verificationStatus !== 'verified' && <button onClick={() => verifyDonor(donor._id, 'verified')}><CheckCircle2 size={12} /> Verify</button>}
                                            {donor.verificationStatus !== 'rejected' && <button onClick={() => verifyDonor(donor._id, 'rejected')}>Reject</button>}
                                          </div>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </>
                              )}

                              {tab === 'users' && (
                                <>
                                  <thead><tr><th>User</th><th>Phone</th><th>Role</th><th>Status</th><th>Joined</th><th>Actions</th></tr></thead>
                                  <tbody>
                                    {rows.results.map((row) => (
                                      <tr key={row.id}>
                                        <td>
                                          <div className="flex gap-8" style={{ alignItems: 'center' }}>
                                            <span className="donor-avatar" style={{ width: 34, height: 34, fontSize: 12, borderRadius: 9 }}>{initials(row.name)}</span>
                                            <span><strong>{row.name}</strong><br /><span className="text-muted">{row.email}</span></span>
                                          </div>
                                        </td>
                                        <td>{row.phone}</td>
                                        <td>
                                          <select
                                            className="status-select"
                                            value={row.role}
                                            onChange={(event) => updateUser(row.id, { role: event.target.value })}
                                          >
                                            <option value="donor">Donor</option>
                                            <option value="requester">Requester</option>
                                            <option value="admin">Admin</option>
                                          </select>
                                        </td>
                                        <td>
                                          <button className={`pill ${row.isActive ? 'pill-green' : 'pill-grey'}`} onClick={() => updateUser(row.id, { isActive: !row.isActive })}>
                                            <span className="dot" /> {row.isActive ? 'Active' : 'Disabled'}
                                          </button>
                                        </td>
                                        <td>{formatDate(row.createdAt)}</td>
                                        <td>
                                          <div className="table-actions">
                                            <button className="danger" onClick={() => deleteUser(row.id)}><Trash2 size={12} /> Delete</button>
                                          </div>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </>
                              )}

                              {tab === 'messages' && (
                                <>
                                  <thead><tr><th>From</th><th>Subject</th><th>Message</th><th>Received</th><th>Actions</th></tr></thead>
                                  <tbody>
                                    {rows.results.map((row) => (
                                      <tr key={row.id} className={row.isRead ? '' : 'table-unread'}>
                                        <td><strong>{row.name}</strong><br /><span className="text-muted">{row.email}</span></td>
                                        <td className="table-primary">{row.subject}</td>
                                        <td className="message-preview">{row.message}</td>
                                        <td>{relativeTime(row.createdAt)}</td>
                                        <td>
                                          <div className="table-actions">
                                            {row.isRead
                                              ? <span className="pill pill-green"><MailCheck size={12} /> Read</span>
                                              : <button onClick={() => markRead(row.id)}><MailCheck size={12} /> Mark read</button>}
                                          </div>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </>
                              )}

                              {tab === 'testimonials' && (
                                <>
                                  <thead><tr><th>Author</th><th>Story</th><th>Status</th><th>Submitted</th><th>Actions</th></tr></thead>
                                  <tbody>
                                    {rows.results.map((row) => (
                                      <tr key={row.id}>
                                        <td>
                                          <strong>{row.name}</strong><br />
                                          <span className="text-muted" style={{ textTransform: 'capitalize' }}>{row.role}</span>
                                        </td>
                                        <td className="message-preview">{row.quote}</td>
                                        <td>
                                          <span className={`pill pill-${row.status === 'approved' ? 'green' : row.status === 'rejected' ? 'grey' : 'amber'}`}>
                                            <span className="dot" /> {row.status}
                                          </span>
                                        </td>
                                        <td>{relativeTime(row.createdAt)}</td>
                                        <td>
                                          <div className="table-actions">
                                            {row.status !== 'approved' && (
                                              <button onClick={() => moderateTestimonial(row.id, 'approved')}>
                                                <CheckCircle2 size={12} /> Approve
                                              </button>
                                            )}
                                            {row.status !== 'rejected' && (
                                              <button className="danger" onClick={() => moderateTestimonial(row.id, 'rejected')}>
                                                Reject
                                              </button>
                                            )}
                                          </div>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </>
                              )}

                              {tab === 'requests' && (
                                <>
                                  <thead><tr><th>Tracking ID</th><th>Patient / Group</th><th>Hospital</th><th>Urgency</th><th>Status</th><th>Posted</th><th>Actions</th></tr></thead>
                                  <tbody>
                                    {rows.results.map((row) => (
                                      <tr key={row._id}>
                                        <td className="table-primary">{row.requestId}</td>
                                        <td><strong>{row.patientName}</strong><br /><span className="text-muted">{row.bloodGroup} · {row.unitsRequired} unit(s)</span></td>
                                        <td>{row.hospitalName}<br /><span className="text-muted">{row.city}</span></td>
                                        <td><EmergencyBadge level={row.emergencyLevel} /></td>
                                        <td>
                                          <select className="status-select" value={row.status} onChange={(event) => changeRequestStatus(row._id, event.target.value)}>
                                            {requestStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
                                          </select>
                                        </td>
                                        <td>{relativeTime(row.createdAt)}</td>
                                        <td><div className="table-actions"><button className="danger" onClick={() => changeRequestStatus(row._id, 'flagged')}><Flag size={12} /> Flag</button></div></td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </>
                              )}
                            </table>
                          </div>
                          <div style={{ padding: '0 20px 20px' }}><Pagination pagination={rows.pagination} onChange={setPage} /></div>
                        </>
                      ) : (
                        <EmptyState
                          title="No records found"
                          description="Try changing your search or filter."
                          icon={tab === 'messages' ? Mail : tab === 'testimonials' ? Quote : UserCog}
                        />
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>
    </div>
  );
}
