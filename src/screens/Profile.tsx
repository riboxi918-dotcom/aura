import { useEffect, useState } from 'react'
import type { Character } from '../data/characters'
import type { BuzzCharacter } from '../data/buzz'
import { getBuzz } from '../data/buzz'
import { buzzMyThreads, type Account, type MyBuzzThread } from '../lib/account'
import { messageCount, type ChatMap, type StoryMap } from '../lib/storage'
import { ChatIcon, SparkIcon, TrashIcon, UserIcon } from '../components/Icons'

type Props = {
  characters: Character[]
  chats: ChatMap
  progress: StoryMap
  account: Account | null
  onOpenChat: (id: string) => void
  onOpenBuzz: (character: BuzzCharacter) => void
  onOpenAdminUsers?: () => void
  onLogin: () => void
  onEditPrefs: () => void
  onLogout: () => void
  onClear: () => void
}

export default function Profile({
  characters,
  chats,
  progress,
  account,
  onOpenChat,
  onOpenBuzz,
  onOpenAdminUsers,
  onLogin,
  onEditPrefs,
  onLogout,
  onClear,
}: Props) {
  const myCharacters = characters.filter((c) => c.custom)
  const conversations = Object.keys(chats).filter((id) => chats[id].length > 1).length
  const storyCount = Object.values(progress).filter((s) => s.parts.length > 0).length
  const [buzzThreads, setBuzzThreads] = useState<MyBuzzThread[]>([])

  useEffect(() => {
    if (!account?.id) {
      setBuzzThreads([])
      return
    }
    let cancelled = false
    void buzzMyThreads()
      .then((data) => {
        if (!cancelled) setBuzzThreads(data.threads.filter((t) => t.messages.length > 0))
      })
      .catch(() => {
        if (!cancelled) setBuzzThreads([])
      })
    return () => {
      cancelled = true
    }
  }, [account?.id])

  const buzzConversations = buzzThreads
    .map((thread) => {
      const base = getBuzz(thread.characterId) ?? {
        id: thread.characterId,
        name: thread.characterId,
        image: '/characters/ken.jpg',
      }
      const character = thread.image && thread.image.startsWith('data:image/')
        ? { ...base, image: thread.image, customImage: true }
        : base
      return { thread, character }
    })
    .sort((a, b) => b.thread.lastTs - a.thread.lastTs)

  const list = Object.keys(chats)
    .map((id) => ({ character: characters.find((c) => c.id === id), list: chats[id] }))
    .filter((item) => item.character)
    .sort((a, b) => (b.list.at(-1)?.ts ?? 0) - (a.list.at(-1)?.ts ?? 0))

  return (
    <div className="page">
      <div className="topbar">
        <div className="brand">Profil</div>
      </div>

      {account ? (
        <div className="account-card">
          <div className="account-top">
            <span className="account-avatar">
              <UserIcon size={20} />
            </span>
            <div>
              <b>{account.profile?.prenom || account.prenom || account.email}</b>
              <span>{account.email}</span>
            </div>
            {account.isAdmin && (
              <span className="badge admin">
                <SparkIcon size={12} /> admin
              </span>
            )}
          </div>

          <div className="account-meta">
            {account.profile?.prefName ? `On t'appelle « ${account.profile.prefName} »` : 'Aucun surnom choisi'}
            {account.profile?.age ? ` · ${account.profile.age} ans` : ''}
            {account.profile?.genre ? ` · ${account.profile.genre}` : ''}
          </div>

          {account.profile?.interests?.length ? (
            <div className="account-interests">
              {account.profile.interests.map((i) => (
                <span key={i}>{i}</span>
              ))}
            </div>
          ) : null}

          <div className="account-actions">
            <button className="btn sm ghost" onClick={onEditPrefs}>
              Mes préférences
            </button>
            <button className="btn sm ghost" onClick={onLogout}>
              Déconnexion
            </button>
          </div>

          {account.isAdmin && onOpenAdminUsers && (
            <div className="account-actions">
              <button className="btn sm" onClick={onOpenAdminUsers} style={{ flex: 1 }}>
                <SparkIcon size={14} /> Voir les comptes et leurs discussions
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="account-card">
          <b>Aucun compte</b>
          <div className="account-meta">
            Crée un compte pour garder tes préférences et écrire à Aura Buzz.
          </div>
          <div className="account-actions">
            <button className="btn sm" onClick={onLogin}>
              Créer un compte
            </button>
          </div>
        </div>
      )}

      <div className="stats">
        <div className="stat">
          <b>{conversations + buzzConversations.length}</b>
          <span>discussions</span>
        </div>
        <div className="stat">
          <b>{messageCount(chats) + buzzThreads.reduce((sum, t) => sum + t.messages.length, 0)}</b>
          <span>messages</span>
        </div>
        <div className="stat">
          <b>{storyCount}</b>
          <span>histoires</span>
        </div>
      </div>

      {myCharacters.length > 0 && (
        <>
          <div className="section-head" style={{ paddingTop: 10 }}>
            <h3>Mes personnages</h3>
            <span>{myCharacters.length}</span>
          </div>
          <div className="row-list">
            {myCharacters.map((c) => (
              <button key={c.id} className="row" onClick={() => onOpenChat(c.id)}>
                <img src={c.image} alt="" />
                <span className="info">
                  <b>{c.name}</b>
                  <span>{c.tagline}</span>
                </span>
                <ChatIcon />
              </button>
            ))}
          </div>
        </>
      )}

      <div className="section-head" style={{ paddingTop: 10 }}>
        <h3>Mes discussions</h3>
        <span>{list.length}</span>
      </div>

      {list.length === 0 && buzzConversations.length === 0 ? (
        <div className="empty">
          Aucune discussion pour le moment.
          <br />
          Choisis un personnage dans Découvrir.
        </div>
      ) : (
        <div className="row-list">
          {buzzConversations.map(({ thread, character }) => {
            const last = thread.messages[thread.messages.length - 1]
            return (
              <button key={thread.characterId} className="row" onClick={() => onOpenBuzz(character)}>
                <img src={character.image} alt="" />
                <span className="info">
                  <b className="name-line">
                    {character.name}
                    <span className="tag-buzz">Aura Buzz</span>
                  </b>
                  <span className="preview">{last?.text ?? ''}</span>
                  {character.status ? <span>{character.status}</span> : null}
                </span>
                <ChatIcon />
              </button>
            )
          })}
          {list.map(({ character, list: messages }) => (
            <button key={character!.id} className="row" onClick={() => onOpenChat(character!.id)}>
              <img src={character!.image} alt="" />
              <span className="info">
                <b>{character!.name}</b>
                <span className="preview">{messages.at(-1)?.content.replace(/\*/g, '')}</span>
              </span>
              <ChatIcon />
            </button>
          ))}
        </div>
      )}

      <div className="section-head" style={{ paddingTop: 18 }}>
        <h3>Réglages</h3>
      </div>
      <div className="row-list">
        <div className="row" style={{ alignItems: 'flex-start', flexDirection: 'column', gap: 4 }}>
          <b style={{ fontSize: 14 }}>Aucune publicité</b>
          <span style={{ fontSize: 12.5, color: '#a294b8', lineHeight: 1.5 }}>
            Aura n'affiche aucune pub et ne vend pas tes conversations. Elles restent sur ton téléphone.
          </span>
        </div>
      </div>

      <div style={{ padding: '14px 18px 30px' }}>
        <button
          className="btn danger"
          style={{ width: '100%' }}
          onClick={() => {
            if (confirm('Effacer toutes tes discussions et histoires ? Cette action est définitive.')) onClear()
          }}
        >
          <TrashIcon /> Effacer mes données
        </button>
      </div>
    </div>
  )
}
