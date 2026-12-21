import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  LayoutDashboard, Droplets, Inbox, UserRound, Bell, Plus, ArrowUpRight,
  CheckCircle2, Clock3, CircleCheck, CalendarHeart, ShieldCheck, X, Pencil,
  MessageSquare, Send,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Loading, { EmptyState } from '../components/Loading';
import Modal from '../components/Modal';
import { StatusBadge, EmergencyBadge, VerificationBadge } from '../components/StatusBadge';
import Pagination from '../components/Pagination';
import { useAuth } from '../context/AuthContext';
import {
  authApi, donorApi, requestApi, notificationApi, testimonialApi,
} from '../services/api';
import { formatDate, relativeTime, initials } from '../utils/format';

const tabs = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'requests', label: 'My requests', icon: Droplets },
  { key: 'received', label: 'Received requests', icon: Inbox },
  { key: 'profile', label: 'My profile', icon: UserRound },
  { key: 'stories', label: 'Stories', icon: MessageSquare },
  { key: 'notifications', label: 'Notifications', icon: Bell },
];

export default function Dashboard() {
  const [params, setParams] = useSearchParams();
  const reduced = useReducedMotion();
  const tabParam = params.get('tab');
  const tab = tabs.some((t) => t.key === tabParam) ? tabParam : 'overview';
  const { user, donor, setDonor, refresh } = useAuth();

  const [myRequests, setMyRequests] = useState({ results: [], pagination: { pages: 1, page: 1 } });
  const [received, setReceived] = useState({ results: [], pagination: { pages: 1, page: 1 } });
  const [notifications, setNotifications] = useState({ notifications: [], unreadCount: 0 });
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [requestPage, setRequestPage] = useState(1);
  const [receivedPage, setReceivedPage] = useState(1);
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({ name: user?.name || '', phone: user?.phone || '', contactConsent: false, isAvailable: true, city: '', address: '' });
  const [saving, setSaving] = useState(false);
  const [stories, setStories] = useState([]);
  const [storyDraft, setStoryDraft] = useState('');
  const [storyError, setStoryError] = useState('');
  const [storySaving, setStorySaving] = useState(false);

  const setTab = (key) => setParams(key === 'overview' ? {} : { tab: key });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [mine, incoming, notes] = await Promise.all([
        requestApi.list({ scope: 'mine', page: requestPage, limit: 5 }),
        requestApi.list({ scope: 'received', page: receivedPage, limit: 5 }),
        notificationApi.list({ limit: 12 }),
      ]);
      setMyRequests(mine.data);
      setReceived(incoming.data);
      setNotifications(notes.data);
      try {
        const donorProfile = await donorApi.mine();
        setProfile(donorProfile.data.donor);
      } catch {
        setProfile(null);
      }
      try {
        const { data } = await testimonialApi.mine();
        setStories(data.results || []);
      } catch {
        setStories([]);
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  }, [requestPage, receivedPage]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (profile) {
      setEditForm({
        name: user?.name || '',
        phone: user?.phone || '',
        contactConsent: Boolean(profile.contactConsent),
        isAvailable: Boolean(profile.isAvailable),
        city: profile.city || '',
        address: profile.address || '',
      });
    }
  }, [profile, user]);

  const toggleAvailability = async () => {
    try {
      const { data } = await donorApi.availability(!profile.isAvailable);
      setProfile((previous) => ({ ...previous, isAvailable: data.isAvailable }));
      setDonor((previous) => (previous ? { ...previous, isAvailable: data.isAvailable } : previous));
      toast.success(data.message);
    } catch (error) {
      toast.error(error.message);
    }
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await authApi.updateMe({ name: editForm.name, phone: editForm.phone });
      if (profile) {
        const { data } = await donorApi.update(profile._id, {
          contactConsent: editForm.contactConsent,
          isAvailable: editForm.isAvailable,
          city: editForm.city,
          address: editForm.address,
        });
        setProfile(data.donor);
        setDonor(data.donor);
      }
      await refresh();
      setEditOpen(false);
      toast.success('Profile updated successfully.');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  const markRead = async (id) => {
    try {
      await notificationApi.read(id);
      setNotifications((previous) => ({
        ...previous,
        unreadCount: Math.max(0, previous.unreadCount - 1),
        notifications: previous.notifications.map((n) => n._id === id ? { ...n, isRead: true } : n),
      }));
    } catch (error) {
      toast.error(error.message);
    }
  };

  const markAllRead = async () => {
    try {
      await notificationApi.readAll();
      setNotifications((previous) => ({
        ...previous,
        unreadCount: 0,
        notifications: previous.notifications.map((n) => ({ ...n, isRead: true })),
      }));
      toast.success('All notifications marked as read.');
    } catch (error) {
      toast.error(error.message);
    }
  };

  const submitStory = async (event) => {
    event.preventDefault();
    const quote = storyDraft.trim();
    if (quote.length < 10 || quote.length > 500) {
      setStoryError('Write between 10 and 500 characters.');
      return;
    }
    setStoryError('');
    setStorySaving(true);
    try {
      const { data } = await testimonialApi.create(quote);
      setStories((previous) => [data.testimonial, ...previous]);
      setStoryDraft('');
      toast.success(data.message || 'Thanks for sharing your story.');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setStorySaving(false);
    }
  };

  const metrics = [
    { label: 'My requests', value: myRequests.pagination.total || 0, icon: Droplets, tone: '' },
    { label: 'Pending', value: (myRequests.results || []).filter((r) => r.status === 'pending').length, icon: Clock3, tone: 'amber' },
    { label: 'Fulfilled', value: (myRequests.results || []).filter((r) => r.status === 'fulfilled').length, icon: CircleCheck, tone: 'green' },
    { label: 'Unread alerts', value: notifications.unreadCount || 0, icon: Bell, tone: 'blue' },
  ];

  return (
    <div className="dash-shell">
      <div className="container" style={{ padding: 0 }}>
        <div className="dash-layout">
          <aside className="dash-sidebar">
            <div className="dash-side-title">Your space</div>
            <nav className="dash-side-nav" aria-label="Dashboard sections">
              {tabs.map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  className={`dash-nav-item${tab === key ? ' active' : ''}`}
                  onClick={() => setTab(key)}
                >
                  <Icon size={17} /> {label}
                  {key === 'notifications' && notifications.unreadCount > 0 && (
                    <span className="badge-count">{notifications.unreadCount}</span>
                  )}
                </button>
              ))}
            </nav>
            {user?.role === 'admin' && (
              <>
                <div className="dash-side-title">Administration</div>
                <Link to="/admin" className="dash-nav-item"><ShieldCheck size={17} /> Admin console</Link>
              </>
            )}
          </aside>

          <main className="dash-main">
            <div className="dash-head">
              <div>
                <h1>Welcome back, {user?.name?.split(' ')[0]}.</h1>
                <p>{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
              </div>
              <div className="dash-actions">
                <Link to="/request-blood" className="btn btn-primary btn-sm"><Plus size={15} /> New request</Link>
                <Link to="/find-donors" className="btn btn-ghost btn-sm">Find donors</Link>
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
              {loading ? <Loading text="Loading your dashboard..." /> : (
                <>
                {tab === 'overview' && (
                  <>
                    <div className="metric-grid">
                      {metrics.map((metric) => (
                        <div className="metric-card" key={metric.label}>
                          <div className="metric-top">
                            <div className={`metric-icon ${metric.tone}`}><metric.icon size={19} /></div>
                          </div>
                          <div className="metric-value">{metric.value}</div>
                          <div className="metric-label">{metric.label}</div>
                        </div>
                      ))}
                    </div>

                    <div className="dash-grid">
                      <div className="panel panel-flush">
                        <div className="panel-head">
                          <div><h3>My blood requests</h3><p>Latest activity from your account</p></div>
                          <button className="link-arrow" onClick={() => setTab('requests')}>View all <ArrowUpRight size={14} /></button>
                        </div>
                        <div className="panel-body" style={{ padding: 0 }}>
                          {myRequests.results.length ? (
                            <div className="table-scroll">
                              <table className="data-table">
                                <thead><tr><th>Request</th><th>Blood</th><th>Location</th><th>Status</th><th /></tr></thead>
                                <tbody>
                                  {myRequests.results.slice(0, 4).map((request) => (
                                    <tr key={request.id}>
                                      <td><strong>{request.requestId}</strong><br /><span className="text-muted">{relativeTime(request.createdAt)}</span></td>
                                      <td className="table-primary">{request.bloodGroup}</td>
                                      <td>{request.city}</td>
                                      <td><StatusBadge status={request.status} /></td>
                                      <td><Link to={`/requests/${request.id}`} className="link-arrow">Open</Link></td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          ) : (
                            <EmptyState
                              title="No requests yet"
                              description="Submit your first blood request to see it tracked here."
                              action={<Link to="/request-blood" className="btn btn-primary btn-sm">Request blood</Link>}
                            />
                          )}
                        </div>
                      </div>

                      <div>
                        <div className="panel" style={{ marginBottom: 18 }}>
                          <div className="panel-head"><h3>Your profile</h3><button className="link-arrow" onClick={() => setEditOpen(true)}>Edit <Pencil size={13} /></button></div>
                          <div className="panel-body">
                            <div className="profile-card-top">
                              <div className="donor-avatar">{initials(user?.name)}</div>
                              <div>
                                <h3>{user?.name}</h3>
                                <p>{user?.email}</p>
                              </div>
                            </div>
                            <div className="info-list" style={{ gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                              <div className="info-item"><span>Role</span><strong style={{ textTransform: 'capitalize' }}>{user?.role}</strong></div>
                              <div className="info-item"><span>Blood group</span><strong>{profile?.bloodGroup || 'Not set'}</strong></div>
                              <div className="info-item"><span>Location</span><strong>{profile ? `${profile.city}, ${profile.state}` : '—'}</strong></div>
                              <div className="info-item"><span>Verification</span>{profile ? <VerificationBadge status={profile.verificationStatus} /> : <strong>—</strong>}</div>
                            </div>
                            {profile && (
                              <div className="toggle-row" style={{ marginTop: 18 }}>
                                <div><strong>Available to donate</strong><span>Toggle your visible donor status</span></div>
                                <button
                                  className={`switch${profile.isAvailable ? ' on' : ''}`}
                                  onClick={toggleAvailability}
                                  aria-label="Toggle donor availability"
                                  aria-pressed={profile.isAvailable}
                                />
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="panel">
                          <div className="panel-head">
                            <h3>Notifications</h3>
                            {notifications.unreadCount > 0 && <button className="link-arrow" onClick={markAllRead}>Mark all read</button>}
                          </div>
                          <div className="panel-body">
                            {notifications.notifications.length ? (
                              <div className="notif-list">
                                {notifications.notifications.slice(0, 4).map((note) => (
                                  <div key={note._id} className={`notif-item${note.isRead ? ' read' : ''}`}>
                                    <span className="notif-dot" />
                                    <div style={{ flex: 1 }}>
                                      <strong>{note.title}</strong>
                                      <p>{note.message}</p>
                                      <time>{relativeTime(note.createdAt)}</time>
                                    </div>
                                    {!note.isRead && <button className="btn-icon" style={{ width: 28, height: 28 }} onClick={() => markRead(note._id)} aria-label="Mark as read"><CheckCircle2 size={14} /></button>}
                                  </div>
                                ))}
                              </div>
                            ) : <p className="text-muted" style={{ fontSize: 13 }}>No notifications yet.</p>}
                            <button className="link-arrow" style={{ marginTop: 16 }} onClick={() => setTab('notifications')}>View all notifications <ArrowUpRight size={14} /></button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {tab === 'requests' && (
                  <div className="panel panel-flush">
                    <div className="panel-head"><div><h3>My blood requests</h3><p>{myRequests.pagination.total} total requests</p></div></div>
                    <div className="panel-body" style={{ padding: 0 }}>
                      {myRequests.results.length ? (
                        <>
                          <div className="table-scroll">
                            <table className="data-table">
                              <thead><tr><th>Tracking ID</th><th>Patient</th><th>Blood / Units</th><th>Hospital</th><th>Required</th><th>Status</th><th /></tr></thead>
                              <tbody>
                                {myRequests.results.map((request) => (
                                  <tr key={request.id}>
                                    <td className="table-primary">{request.requestId}</td>
                                    <td><strong>{request.patientName}</strong></td>
                                    <td>{request.bloodGroup} · {request.unitsRequired}</td>
                                    <td>{request.hospitalName}<br /><span className="text-muted">{request.city}</span></td>
                                    <td>{formatDate(request.requiredDate)}</td>
                                    <td><StatusBadge status={request.status} /></td>
                                    <td><Link to={`/requests/${request.id}`} className="link-arrow">Manage</Link></td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                          <div style={{ padding: '0 20px 20px' }}>
                            <Pagination pagination={myRequests.pagination} onChange={setRequestPage} />
                          </div>
                        </>
                      ) : (
                        <EmptyState title="No blood requests yet" description="When you submit a request, it will appear here with its tracking ID." action={<Link to="/request-blood" className="btn btn-primary btn-sm">Submit a request</Link>} />
                      )}
                    </div>
                  </div>
                )}

                {tab === 'received' && (
                  <div className="panel panel-flush">
                    <div className="panel-head"><div><h3>Requests matching your profile</h3><p>Open requests for your blood group in your area</p></div></div>
                    <div className="panel-body" style={{ padding: 0 }}>
                      {received.results.length ? (
                        <>
                          <div className="table-scroll">
                            <table className="data-table">
                              <thead><tr><th>Request</th><th>Blood</th><th>Hospital</th><th>Urgency</th><th>Posted</th><th /></tr></thead>
                              <tbody>
                                {received.results.map((request) => (
                                  <tr key={request.id}>
                                    <td className="table-primary">{request.requestId}<br /><span className="text-muted">{request.isOwner ? 'Your request' : request.requesterName}</span></td>
                                    <td>{request.bloodGroup} · {request.unitsRequired} unit(s)</td>
                                    <td>{request.hospitalName}<br /><span className="text-muted">{request.city}, {request.state}</span></td>
                                    <td><EmergencyBadge level={request.emergencyLevel} /></td>
                                    <td>{relativeTime(request.createdAt)}</td>
                                    <td><Link to={request.contactNumber || request.isOwner ? `/requests/${request.id}` : `/track/${request.requestId}`} className="link-arrow">Details</Link></td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                          <div style={{ padding: '0 20px 20px' }}>
                            <Pagination pagination={received.pagination} onChange={setReceivedPage} />
                          </div>
                        </>
                      ) : (
                        <EmptyState title="No matching requests right now" description="You'll see open requests that match your blood group and location here." />
                      )}
                    </div>
                  </div>
                )}

                {tab === 'profile' && (
                  <div className="dash-grid" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)' }}>
                    <div className="panel">
                      <div className="panel-head"><h3>Account & donor profile</h3><button className="link-arrow" onClick={() => setEditOpen(true)}><Pencil size={13} /> Edit profile</button></div>
                      <div className="panel-body">
                        <div className="profile-card-top">
                          <div className="donor-avatar">{initials(user?.name)}</div>
                          <div><h3>{user?.name}</h3><p>{user?.email} · {user?.phone}</p></div>
                        </div>
                        <div className="info-list">
                          <div className="info-item"><span>Blood group</span><strong>{profile?.bloodGroup || 'Not provided'}</strong></div>
                          <div className="info-item"><span>Date of birth</span><strong>{formatDate(profile?.dateOfBirth)}</strong></div>
                          <div className="info-item"><span>City / State</span><strong>{profile ? `${profile.city}, ${profile.state}` : '—'}</strong></div>
                          <div className="info-item"><span>PIN code</span><strong>{profile?.pincode || '—'}</strong></div>
                          <div className="info-item"><span>Verification</span>{profile ? <VerificationBadge status={profile.verificationStatus} /> : <strong>—</strong>}</div>
                          <div className="info-item"><span>Contact sharing</span><strong>{profile?.contactConsent ? 'Enabled' : 'Disabled'}</strong></div>
                        </div>
                        {profile && (
                          <div className="toggle-row" style={{ marginTop: 18 }}>
                            <div><strong>Available to donate</strong><span>Currently visible in donor searches</span></div>
                            <button className={`switch${profile.isAvailable ? ' on' : ''}`} onClick={toggleAvailability} aria-label="Toggle availability" aria-pressed={profile.isAvailable} />
                          </div>
                        )}
                      </div>
                    </div>

                    <div>
                      <div className="panel" style={{ marginBottom: 18 }}>
                        <div className="panel-head"><h3>My donation history</h3></div>
                        <div className="panel-body">
                          <div className="flex-center" style={{ flexDirection: 'column', textAlign: 'center', padding: '10px 0' }}>
                            <div className="metric-icon" style={{ width: 56, height: 56 }}><CalendarHeart size={26} /></div>
                            <div className="metric-value" style={{ marginTop: 14 }}>{profile?.totalDonations ?? 0}</div>
                            <p className="text-muted" style={{ fontSize: 13 }}>Donations recorded on your profile</p>
                            <p className="field-hint" style={{ marginTop: 12 }}>
                              Last recorded donation: {formatDate(profile?.lastDonationDate)}
                            </p>
                          </div>
                          <div className="notice-box" style={{ marginTop: 18 }}>
                            <ShieldCheck size={16} />
                            <span>Donation records are maintained by blood banks. Update your last donation date if needed via Edit profile.</span>
                          </div>
                        </div>
                      </div>
                      <div className="panel">
                        <div className="panel-head"><h3>Account security</h3></div>
                        <div className="panel-body">
                          <Link to="/forgot-password" className="link-arrow">Reset your password <ArrowUpRight size={14} /></Link>
                          <p className="field-hint" style={{ marginTop: 10 }}>Use the recovery link if you need to change your password.</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {tab === 'stories' && (
                  <div className="story-dashboard">
                    <div className="panel story-compose">
                      <div className="panel-head">
                        <div>
                          <h3>Share your story</h3>
                          <p>Tell the community how BloodBridge helped. Every story is reviewed before publishing.</p>
                        </div>
                      </div>
                      <div className="panel-body">
                        <form onSubmit={submitStory} noValidate>
                          <div className="field">
                            <label htmlFor="story-quote">Your story</label>
                            <textarea
                              id="story-quote"
                              className="textarea"
                              rows={5}
                              maxLength={500}
                              placeholder="Share a real experience in your own words (10–500 characters)..."
                              value={storyDraft}
                              aria-invalid={Boolean(storyError)}
                              onChange={(event) => {
                                setStoryDraft(event.target.value);
                                if (storyError) setStoryError('');
                              }}
                            />
                            <div className="story-form-foot">
                              <span className={storyError ? 'story-error' : 'field-hint'} role={storyError ? 'alert' : undefined}>
                                {storyError || 'Your name and role are attached automatically. Stories appear publicly after approval.'}
                              </span>
                              <span className={`story-counter${storyDraft.trim().length > 480 ? ' near-limit' : ''}`}>
                                {storyDraft.length}/500
                              </span>
                            </div>
                          </div>
                          <div className="flex gap-12" style={{ marginTop: 18, justifyContent: 'flex-end' }}>
                            <button type="submit" className="btn btn-primary btn-sm" disabled={storySaving}>
                              {storySaving ? 'Submitting...' : 'Submit story'} <Send size={14} />
                            </button>
                          </div>
                        </form>
                      </div>
                    </div>

                    <div className="panel panel-flush story-list-panel">
                      <div className="panel-head">
                        <div>
                          <h3>My submissions</h3>
                          <p>{stories.length} {stories.length === 1 ? 'story' : 'stories'} shared</p>
                        </div>
                      </div>
                      <div className="panel-body">
                        {stories.length ? (
                          <div className="story-list">
                            {stories.map((story) => (
                              <article className="story-item" key={story.id}>
                                <div className="story-item-top">
                                  <span className={`pill pill-${story.status === 'approved' ? 'green' : story.status === 'rejected' ? 'grey' : 'amber'}`}>
                                    <span className="dot" /> {story.status}
                                  </span>
                                  <time className="story-date" dateTime={story.createdAt}>{formatDate(story.createdAt)}</time>
                                </div>
                                <p>{story.quote}</p>
                                <span className="story-item-meta">{story.name} · {story.role}</span>
                              </article>
                            ))}
                          </div>
                        ) : (
                          <EmptyState
                            title="No stories yet"
                            description="Share your first story above. It will appear here with its review status."
                            icon={MessageSquare}
                          />
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {tab === 'notifications' && (
                  <div className="panel panel-flush">
                    <div className="panel-head">
                      <div><h3>Notifications</h3><p>{notifications.unreadCount} unread</p></div>
                      {notifications.unreadCount > 0 && <button className="link-arrow" onClick={markAllRead}>Mark all as read</button>}
                    </div>
                    <div className="panel-body">
                      {notifications.notifications.length ? (
                        <div className="notif-list">
                          {notifications.notifications.map((note) => (
                            <div key={note._id} className={`notif-item${note.isRead ? ' read' : ''}`}>
                              <span className="notif-dot" />
                              <div style={{ flex: 1 }}>
                                <strong>{note.title}</strong>
                                <p>{note.message}</p>
                                <time>{formatDate(note.createdAt, { hour: 'numeric', minute: '2-digit' })}</time>
                              </div>
                              {!note.isRead && <button className="btn btn-outline btn-sm" onClick={() => markRead(note._id)}>Mark read</button>}
                            </div>
                          ))}
                        </div>
                      ) : <EmptyState title="Nothing here yet" description="Notifications about requests and your profile will appear here." icon={Bell} />}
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

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit your profile">
        <form onSubmit={saveProfile}>
          <div className="form-grid">
            <div className="field"><label>Full name</label><input className="input" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} /></div>
            <div className="field"><label>Phone</label><input className="input" maxLength={10} value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value.replace(/\D/g, '') })} /></div>
            {profile && (
              <>
                <div className="field"><label>City</label><input className="input" value={editForm.city} onChange={(e) => setEditForm({ ...editForm, city: e.target.value })} /></div>
                <div className="field"><label>Address (private)</label><input className="input" value={editForm.address} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} /></div>
              </>
            )}
          </div>
          {profile && (
            <>
              <label className="checkbox-row" style={{ marginTop: 18 }}>
                <input type="checkbox" checked={editForm.isAvailable} onChange={(e) => setEditForm({ ...editForm, isAvailable: e.target.checked })} />
                <span>Available to donate</span>
              </label>
              <label className="checkbox-row" style={{ marginTop: 10 }}>
                <input type="checkbox" checked={editForm.contactConsent} onChange={(e) => setEditForm({ ...editForm, contactConsent: e.target.checked })} />
                <span>Allow signed-in members to view my contact details</span>
              </label>
            </>
          )}
          <div className="flex gap-12" style={{ marginTop: 22, justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditOpen(false)}><X size={14} /> Cancel</button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>{saving ? 'Saving...' : 'Save changes'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
