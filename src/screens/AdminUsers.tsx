import { useCallback, useEffect, useRef, useState } from 'react'
import { adminChats, adminThread, adminThreads, adminUsers, type AdminAiChat, type AdminThread, type AdminUser, type BuzzMessage } from '../lib/account'
import { getBuzz } from '../data/buzz'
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

type OpenBuzz = {
  characterId: string
  name: string
  image: string
  status?: string
  messages: BuzzMessage[]
}

export default function AdminUsers({ onBack, onOpenBuzz }: Props) {
  const [users, setUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [selected, setSelected] = useState<AdminUser | null>(null)
  const [chats, setChats] = useState<AdminAiChat[]>([])
  const [loadingChats, setLoadingChats] = useState(false)
  const [openChat, setOpenChat] = useState<AdminAiChat | null>(null)
  const [openBuzz, setOpenBuzz] = useState<OpenBuzz | null>(null)
  const [loadingBuzz, setLoadingBuzz] = useState(false)
  const [buzzThreads, setBuzzThreads] = useState<AdminThread[]>([])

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
    setOpenBuzz(null)
    setChats([])
    setLoadingChats(true)
    try {
      const [chatData, threadData] = await Promise.all([
        adminChats(user.id),
        adminThreads().catch(() => ({ threads: [] as AdminThread[] })),
      ])
      setChats(chatData.chats)
      setBuzzThreads(threadData.threads.filter((t) => t.userId === user.id))
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoadingChats(false)
    }
  }

  async function openBuzzThread(characterId: string) {
    if (!selected) return
    setLoadingBuzz(true)
    try {
      const character = getBuzz(characterId) ?? {
        id: characterId,
        name: characterId,
        image: '/characters/ken.jpg',
      }
      const data = await adminThread(selected.id, characterId)
      setOpenBuzz({
        characterId,
        name: character.name,
        image: data.image && data.image.startsWith('data:image/') ? data.image : character.image,
        status: character.status,
        messages: data.messages,
      })
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoadingBuzz(false)
    }
  }

  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollTop = el.scrollHeight
  }, [openChat, openBuzz])

  function back() {
    if (openBuzz) {
      setOpenBuzz(null)
      return
    }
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

  if (openBuzz) {
    return (
      <div className="chat">
        <div className="chat-head">
          <button className="icon-btn" onClick={() => setOpenBuzz(null)} aria-label="Retour">
            <ArrowLeftIcon />
          </button>
          <img className="avatar" src={openBuzz.image} alt="" />
          <div className="who">
            <b className="name-line">
              {openBuzz.name}
              <span className="tag-buzz">Aura Buzz</span>
            </b>
            <span>
              avec {selected?.profile?.prenom || selected?.email || 'ce membre'}
              {openBuzz.status ? ` · ${openBuzz.status}` : ''}
              {openBuzz.messages.length > 0 ? ` · ${openBuzz.messages.length} messages` : ''}
            </span>
          </div>
        </div>

        <div className="msgs" ref={scroller}>
          {loadingBuzz ? (
            <div className="empty">Chargement…</div>
          ) : openBuzz.messages.length === 0 ? (
            <div className="empty">Aucun message.</div>
          ) : (
            openBuzz.messages.map((m) => (
              <div key={m.id}>
                <div className={`msg ${m.from === 'admin' ? 'user' : 'assistant'}`}>
                  {m.from === 'user' && <img className="mini" src={openBuzz.image} alt="" />}
                  <div className="bubble">{plain(m.text)}</div>
                </div>
                <div className="msg-time">{formatTime(m.ts)}</div>
              </div>
            ))
          )}
        </div>
      </div>
    )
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
              <div key={index}>
                <div className={`msg ${m.role === 'user' ? 'user' : 'assistant'}`}>
                  {m.role === 'assistant' && openChat.meta.image && (
                    <img className="mini" src={openChat.meta.image} alt="" />
                  )}
                  <div className="bubble">{plain(m.content)}</div>
                </div>
                <div className="msg-time">{formatTime(m.ts)}</div>
              </div>
            ))
          )}
        </div>
      </div>
    )
  }

  if (selected) {
    const totalBuzzMessages = selected.buzzMessages
    const hasBuzz = totalBuzzMessages > 0 || selected.buzzConversations > 0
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
          {!hasBuzz && onOpenBuzz && (
            <div className="account-actions">
              <button className="btn sm ghost" onClick={() => onOpenBuzz(selected)}>
                Voir ses Aura Buzz
              </button>
            </div>
          )}
        </div>

        {error && <div className="demo-note" role="alert">{error}</div>}

        {hasBuzz && (
          <>
            <div className="section-head" style={{ paddingTop: 14 }}>
              <h3>Ses Aura Buzz</h3>
              <span>{selected.buzzConversations}</span>
            </div>
            <div className="row-list">
              {buzzThreads.map((t) => {
                const base = getBuzz(t.characterId) ?? { id: t.characterId, name: t.characterId, image: '/characters/ken.jpg' }
                const character = t.image && t.image.startsWith('data:image/') ? { ...base, image: t.image } : base
                return (
                  <button key={t.characterId} className="row" onClick={() => void openBuzzThread(t.characterId)} disabled={loadingBuzz}>
                    <img src={character.image} alt="" />
                    <span className="info">
                      <b className="name-line">
                        {character.name}
                        <span className="tag-buzz">Aura Buzz</span>
                      </b>
                      <span className="preview">{t.last}</span>
                      <span>{character.status ? `${character.status} · ` : ''}{formatDate(t.lastTs)}</span>
                    </span>
                    <ChatIcon />
                  </button>
                )
              })}
            </div>
          </>
        )}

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
                    <span className="preview">
                      {last ? `${last.role === 'user' ? 'Lui : ' : ''}${plain(last.content)}` : ''}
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
