import { useEffect, useMemo, useRef, useState } from 'react'
import Discover from './screens/Discover'
import CharacterSheet from './screens/CharacterSheet'
import ChatView from './screens/ChatView'
import Stories from './screens/Stories'
import StoryView from './screens/StoryView'
import Profile from './screens/Profile'
import Create from './screens/Create'
import Buzz from './screens/Buzz'
import BuzzChat from './screens/BuzzChat'
import Admin from './screens/Admin'
import AdminUsers from './screens/AdminUsers'
import Auth from './screens/Auth'
import Download from './screens/Download'
import { characters } from './data/characters'
import type { BuzzCharacter } from './data/buzz'
import { getStory } from './data/stories'
import { buildCharacter, loadCustom, saveCustom, type Draft } from './lib/custom'
import { cachedAccount, logout, me, syncChat, type Account } from './lib/account'
import { fetchNewBuzz, initNotifications, notifyNewBuzz } from './lib/notify'
import {
  clearAll,
  loadChats,
  loadStories,
  newId,
  saveChats,
  saveStories,
  type ChatMap,
  type Message,
  type StoryMap,
} from './lib/storage'
import { BookIcon, ChatIcon, CompassIcon, CreateIcon, SparkIcon, UserIcon } from './components/Icons'

type Route =
  | { name: 'discover' }
  | { name: 'stories' }
  | { name: 'buzz' }
  | { name: 'create' }
  | { name: 'profile' }
  | { name: 'admin' }
  | { name: 'adminUsers' }
  | { name: 'auth' }
  | { name: 'character'; id: string }
  | { name: 'chat'; id: string }
  | { name: 'buzzchat'; character: BuzzCharacter }
  | { name: 'story'; id: string }

export default function App() {
  const isDownloadPage = window.location.pathname === '/telecharger' || window.location.pathname === '/download'
  const [route, setRoute] = useState<Route>({ name: 'discover' })
  const [custom, setCustom] = useState(() => loadCustom())
  const [chats, setChats] = useState<ChatMap>(() => loadChats())
  const [progress, setProgress] = useState<StoryMap>(() => loadStories())
  const [account, setAccount] = useState<Account | null>(() => cachedAccount())

  useEffect(() => saveChats(chats), [chats])
  useEffect(() => saveStories(progress), [progress])
  useEffect(() => saveCustom(custom), [custom])

  // Copie des discussions IA vers le serveur, pour que l'admin puisse les voir.
  // On ne copie que les discussions du compte connecté. Sans compte, rien n'est envoyé.
  const accountId = account?.id
  useEffect(() => {
    if (!accountId) return
    for (const [characterId, list] of Object.entries(chats)) {
      if (!list || list.length === 0) continue
      const character = allRef.current.find((c) => c.id === characterId)
      if (!character) continue
      void syncChat(characterId, list.map((m) => ({ role: m.role, content: m.content, ts: m.ts })), {
        name: character.name,
        image: character.image,
        tagline: character.tagline,
      })
    }
  }, [chats, accountId])

  useEffect(() => {
    void me().then((user) => {
      if (user) setAccount(user)
    })
  }, [])

  // Notifications : permission, jeton push du téléphone, et veille
  // sur les nouveaux messages Aura Buzz quand on est ailleurs dans l'app.
  const routeRef = useRef(route)
  routeRef.current = route
  useEffect(() => {
    void initNotifications((characterId) => {
      void import('./data/buzz').then(({ getBuzz }) => {
        const character = getBuzz(characterId)
        if (character) setRoute({ name: 'buzzchat', character })
      })
    })
    let cancelled = false
    let timer: number | undefined
    const check = async () => {
      if (cancelled) return
      try {
        if (routeRef.current.name === 'buzzchat') return
        if (!cachedAccount()) return
        const items = await fetchNewBuzz()
        if (items.length > 0) await notifyNewBuzz(items)
      } catch {
        /* pas de compte ou serveur injoignable */
      }
    }
    const start = () => {
      void check()
      timer = window.setInterval(check, 15000)
    }
    start()
    return () => {
      cancelled = true
      if (timer) window.clearInterval(timer)
    }
  }, [])

  const all = useMemo(() => [...custom, ...characters], [custom])
  const allRef = useRef(all)
  allRef.current = all
  const find = (id: string) => allRef.current.find((c) => c.id === id)

  function openChat(id: string) {
    const character = find(id)
    if (!character) return
    setChats((prev) => {
      if (prev[id] && prev[id].length > 0) return prev
      const greeting: Message = {
        id: newId(),
        role: 'assistant',
        content: character.greeting,
        ts: Date.now(),
      }
      return { ...prev, [id]: [greeting] }
    })
    setRoute({ name: 'chat', id })
  }

  function openBuzz(character: BuzzCharacter) {
    if (!account) {
      setRoute({ name: 'auth' })
      return
    }
    setRoute({ name: 'buzzchat', character })
  }

  function createCharacter(draft: Draft) {
    const character = buildCharacter(draft)
    setCustom((prev) => [character, ...prev])
    setRoute({ name: 'character', id: character.id })
  }

  const isTab =
    route.name === 'discover' ||
    route.name === 'stories' ||
    route.name === 'buzz' ||
    route.name === 'create' ||
    route.name === 'profile' ||
    route.name === 'admin' ||
    route.name === 'adminUsers'

  const tabs = [
    { name: 'discover' as const, label: 'Découvrir', icon: <CompassIcon /> },
    { name: 'stories' as const, label: 'Histoires', icon: <BookIcon /> },
    { name: 'buzz' as const, label: 'Aura Buzz', icon: <ChatIcon size={21} stroke={1.8} /> },
    { name: 'create' as const, label: 'Créer', icon: <CreateIcon /> },
    { name: 'profile' as const, label: 'Profil', icon: <UserIcon /> },
    ...(account?.isAdmin
      ? [{ name: 'admin' as const, label: 'Admin', icon: <SparkIcon size={21} stroke={1.8} /> }]
      : []),
  ]

  let screen
  if (route.name === 'discover') {
    screen = (
      <Discover
        characters={all}
        chats={chats}
        onOpenCharacter={(id) => setRoute({ name: 'character', id })}
        onOpenChat={openChat}
        onCreate={() => setRoute({ name: 'create' })}
      />
    )
  } else if (route.name === 'stories') {
    screen = <Stories progress={progress} onOpen={(id) => setRoute({ name: 'story', id })} />
  } else if (route.name === 'buzz') {
    screen = <Buzz account={account} onOpen={openBuzz} onNeedAccount={() => setRoute({ name: 'auth' })} />
  } else if (route.name === 'create') {
    screen = <Create onCreate={createCharacter} />
  } else if (route.name === 'profile') {
    screen = (
      <Profile
        characters={all}
        chats={chats}
        progress={progress}
        account={account}
        onOpenChat={openChat}
        onOpenBuzz={openBuzz}
        onOpenAdminUsers={() => setRoute({ name: 'adminUsers' })}
        onLogin={() => setRoute({ name: 'auth' })}
        onEditPrefs={() => setRoute({ name: 'auth' })}
        onLogout={() => {
          void logout()
          setAccount(null)
          setRoute({ name: 'discover' })
        }}
        onClear={() => {
          clearAll()
          setChats({})
          setProgress({})
          setRoute({ name: 'discover' })
        }}
      />
    )
  } else if (route.name === 'adminUsers') {
    screen = <AdminUsers onBack={() => setRoute({ name: 'profile' })} onOpenBuzz={() => setRoute({ name: 'admin' })} />
  } else if (route.name === 'admin') {
    screen = <Admin onBack={() => setRoute({ name: 'profile' })} />
  } else if (route.name === 'auth') {
    screen = (
      <Auth
        edit={account}
        onDone={(user) => {
          setAccount(user)
          setRoute({ name: 'buzz' })
        }}
        onCancel={() => setRoute(account ? { name: 'profile' } : { name: 'buzz' })}
      />
    )
  } else if (route.name === 'buzzchat') {
    screen = <BuzzChat character={route.character} onBack={() => setRoute({ name: 'buzz' })} />
  } else if (route.name === 'character') {
    const character = find(route.id)
    if (!character) {
      screen = <div className="empty">Personnage introuvable.</div>
    } else {
      screen = (
        <CharacterSheet
          character={character}
          hasChat={(chats[character.id]?.length ?? 0) > 0}
          onBack={() => setRoute({ name: 'discover' })}
          onStart={() => openChat(character.id)}
        />
      )
    }
  } else if (route.name === 'chat') {
    const character = find(route.id)
    if (!character) {
      screen = <div className="empty">Personnage introuvable.</div>
    } else {
      screen = (
        <ChatView
          character={character}
          messages={chats[character.id] ?? []}
          setMessages={(updater) =>
            setChats((prev) => ({ ...prev, [character.id]: updater(prev[character.id] ?? []) }))
          }
          onBack={() => setRoute({ name: 'character', id: character.id })}
        />
      )
    }
  } else {
    const story = getStory(route.id)
    if (!story) {
      screen = <div className="empty">Histoire introuvable.</div>
    } else {
      screen = (
        <StoryView
          story={story}
          parts={progress[story.id]?.parts ?? []}
          setParts={(updater) =>
            setProgress((prev) => {
              const current = prev[story.id]?.parts ?? []
              return { ...prev, [story.id]: { parts: updater(current), updated: Date.now() } }
            })
          }
          onBack={() => setRoute({ name: 'stories' })}
        />
      )
    }
  }

  return (
    <>
      {isDownloadPage ? (
        <Download />
      ) : (
        <>
          <div className={isTab ? 'shell' : 'shell no-nav'}>{screen}</div>

          {isTab && (
            <nav className="nav" style={{ gridTemplateColumns: `repeat(${tabs.length}, 1fr)` }}>
              {tabs.map((tab) => (
                <button
                  key={tab.name}
                  className={route.name === tab.name ? 'active' : ''}
                  onClick={() => setRoute({ name: tab.name } as Route)}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
            </nav>
          )}
        </>
      )}
    </>
  )
}
