import { useCallback, useEffect, useRef, useState } from 'react'
import { adminChats, adminUsers, type AdminAiChat, type AdminUser } from '../lib/account'
import { ArrowLeftIcon, ChatIcon, UserIcon } from '../components/Icons'

type Props = {
  onBack: () => void
  onOpenBuzz?: (user: AdminUser) => void
}

function formatDate(ts?: number): string {
  if (!ts) return ''
  return new Date(ts).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
}

function formatTime(ts: number): string {
  const d = new Date(ts)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

function plain(text: string): string {
  return text.replace(/\*/g, '').trim()
}

export default function AdminUsers({ onBack, onOpenBuzz }: Props) {
  const [users, setUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [selected, setSelected] = useState<AdminUser | null>(null)
  const [chats, setChats] = useState<AdminAiChat[]>([])
  const [loadingChats, setLoadingChats] = useState(false)
  const [openChat, setOpenChat] = useState<AdminAiChat | null>(null)

  const scroller = useRef<HTMLDivElement>(null)

  const loadUsers = useCallback(async () => {
    try {
      const data = await adminUsers()
      setUsers(data.users)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadUsers()
    const timer = setInterval(() => void loadUsers(), 15000)
    return () => clearInterval(timer)
  }, [loadUsers])

  async function openUser(user: AdminUser) {
    setSelected(user)
    setOpenChat(null)
    setChats([])
    setLoadingChats(true)
    try {
      const data = await adminChats(user.id)
      setChats(data.chats)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoadingChats(false)
    }
  }

  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollTop = el.scrollHeight
  }, [openChat])

  function back() {
    if (openChat) {
      setOpenChat(null)
      return
    }
    if (selected) {
      setSelected(null)
      setChats([])
      void loadUsers()
      return
    }
    onBack()
  }

  if (openChat) {
    return (
      <div className="chat">
        <div className="chat-head">
          <button className="icon-btn" onClick={() => setOpenChat(null)} aria-label="Retour">
            <ArrowLeftIcon />
          </button>
          {openChat.meta.image ? (
            <img className="avatar" src={openChat.meta.image} alt="" />
          ) : (
            <span className="account-avatar">{openChat.meta.name.slice(0, 1).toUpperCase()}</span>
          )}
          <div className="who">
            <b>{openChat.meta.name}</b>
            <span>
              avec {selected?.profile?.prenom || selected?.email || 'ce membre'}
              {openChat.messages.length > 0 ? ` · ${openChat.messages.length} messages` : ''}
            </span>
          </div>
        </div>

        <div className="msgs" ref={scroller}>
          {openChat.messages.length === 0 ? (
            <div className="empty">Aucun message.</div>
          ) : (
            openChat.messages.map((m, index) => (
              <div key={index} className={`msg ${m.role === 'user' ? 'user' : 'assistant'}`}>
                {m.role === 'assistant' && openChat.meta.image && (
                  <img className="mini" src={openChat.meta.image} alt="" />
                )}
                <div className="bubble">{plain(m.content)}</div>
                <div className="msg-time" style={{ alignSelf: 'flex-end' }}>
                  {formatTime(m.ts)}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    )
  }

  if (selected) {
    return (
      <div className="page">
        <div className="topbar">
          <button className="icon-btn" onClick={back} aria-label="Retour">
            <ArrowLeftIcon />
          </button>
          <div className="brand">Compte</div>
        </div>

        <div className="account-card">
          <div className="account-top">
            <span className="account-avatar">
              <UserIcon size={20} />
            </span>
            <div>
              <b>{selected.profile?.prenom || selected.prenom || selected.email}</b>
              <span>{selected.email}{selected.isAdmin ? ' · admin' : ''}</span>
            </div>
          </div>
          <div className="account-meta">
            Compte créé le {formatDate(selected.createdAt)}
            {selected.profile?.age ? ` · ${selected.profile.age} ans` : ''}
            {selected.profile?.genre ? ` · ${selected.profile.genre}` : ''}
            {selected.profile?.prefName ? ` · à appeler « ${selected.profile.prefName} »` : ''}
          </div>
          {selected.profile?.interests?.length ? (
            <div className="account-interests">
              {selected.profile.interests.map((interest) => (
                <span key={interest}>{interest}</span>
              ))}
            </div>
          ) : null}
          {selected.profile?.notes ? (
            <div className="account-meta">Notes : {selected.profile.notes}</div>
          ) : null}
          <div className="account-meta">
            {selected.aiChats} discussion(s) IA · {selected.aiMessages} messages
            {selected.buzzConversations > 0
              ? ` · ${selected.buzzConversations} Aura Buzz · ${selected.buzzMessages} messages`
              : ''}
          </div>
          {onOpenBuzz && (
            <div className="account-actions">
              <button className="btn sm ghost" onClick={() => onOpenBuzz(selected)}>
                Voir ses Aura Buzz
              </button>
            </div>
          )}
        </div>

        {error && <div className="demo-note" role="alert">{error}</div>}

        <div className="section-head" style={{ paddingTop: 14 }}>
          <h3>Ses personnages IA</h3>
          <span>{chats.length}</span>
        </div>

        {loadingChats ? (
          <div className="empty">Chargement…</div>
        ) : chats.length === 0 ? (
          <div className="empty">
            Aucune discussion IA pour ce compte.
            <br />
            Les discussions apparaissent ici quand le membre discute avec un personnage.
          </div>
        ) : (
          <div className="row-list">
            {chats.map((chat) => {
              const last = chat.messages[chat.messages.length - 1]
              return (
                <button
                  key={chat.characterId}
                  className="row"
                  onClick={() => setOpenChat(chat)}
                >
                  {chat.meta.image ? (
                    <img src={chat.meta.image} alt="" />
                  ) : (
                    <span className="account-avatar">{chat.meta.name.slice(0, 1).toUpperCase()}</span>
                  )}
                  <span className="info">
                    <b>{chat.meta.name}</b>
                    <span>
                      {last ? `${last.role === 'user' ? 'Lui : ' : ''}${plain(last.content).slice(0, 70)}` : ''}
                    </span>
                    <span>
                      {chat.messages.length} messages · {formatDate(chat.lastTs)}
                    </span>
                  </span>
                  <ChatIcon />
                </button>
              )
            })}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="page">
      <div className="topbar">
        <button className="icon-btn" onClick={onBack} aria-label="Retour">
          <ArrowLeftIcon />
        </button>
        <div className="brand">Comptes créés</div>
        <span className="badge">{users.length}</span>
      </div>

      {error && <div className="demo-note" role="alert">{error}</div>}

      {loading ? (
        <div className="empty">Chargement…</div>
      ) : users.length === 0 ? (
        <div className="empty">Aucun compte pour le moment.</div>
      ) : (
        <div className="row-list">
          {users.map((user) => (
            <button key={user.id} className="row" onClick={() => void openUser(user)}>
              <span className="account-avatar">
                <UserIcon size={20} />
              </span>
              <span className="info">
                <b>
                  {user.profile?.prenom || user.prenom || user.email}
                  {user.isAdmin ? ' · admin' : ''}
                </b>
                <span>{user.email}</span>
                <span>
                  {user.aiChats} IA · {user.aiMessages} messages
                  {user.buzzMessages > 0 ? ` · ${user.buzzMessages} Buzz` : ''}
                  {user.createdAt ? ` · ${formatDate(user.createdAt)}` : ''}
                </span>
              </span>
              <ChatIcon />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
