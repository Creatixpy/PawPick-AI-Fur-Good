import { pageTitle } from '@/lib/locale'
import { Board } from '@/components/Board'
export default function Page() {
  return <Board />
}

export const generateMetadata = pageTitle('Leaderboard', 'Ranking', 'Kedudukan')
