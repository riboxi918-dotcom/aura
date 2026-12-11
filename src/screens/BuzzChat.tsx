import { useEffect, useRef, useState } from 'react'
import type { BuzzCharacter } from '../data/buzz'
import { buzzSend, buzzThread, type BuzzMessage } from '../lib/account'
import { notifyNewBuzz, fetchNewBuzz, markSeen } from '../lib/notify'
import { useAutoScroll } from '../lib/scroll'
import { ArrowLeftIcon, SendIcon } from '../components/Icons'

type Props = { character:ωτερ BuzzCharacter; onBack: () => void }
