import { HomePage } from './views/Home.jsx';
import { VisionPage } from './views/Vision.jsx';
import { GoalsPage, GoalPage } from './views/Goals.jsx';
import { HabitsPage } from './views/Habits.jsx';
import { DayPage, WeekPage, MonthPage } from './views/Calendar.jsx';
import { CollegePage } from './views/College.jsx';
import { MoneyPage } from './views/Money.jsx';
import { HealthPage } from './views/Health.jsx';
import { BucketPage } from './views/Bucket.jsx';
import { JournalPage } from './views/Journal.jsx';
import { WinsPage, InsightsPage } from './views/Insights.jsx';
import { SettingsPage } from './views/Settings.jsx';
import { HardPage } from './views/HardDay.jsx';
import { StudyPage } from './views/Study.jsx';
import { FocusPage } from './views/Focus.jsx';
import { CareerPage } from './views/Career.jsx';
import { GardenPage } from './views/Garden.jsx';
const PAGES = {
  garden: GardenPage,
  career: CareerPage,
  focus: FocusPage,
  study: StudyPage,
  home: HomePage,
  vision: VisionPage,
  goals: GoalsPage,
  goal: GoalPage,
  habits: HabitsPage,
  day: DayPage,
  week: WeekPage,
  month: MonthPage,
  college: CollegePage,
  money: MoneyPage,
  health: HealthPage,
  bucket: BucketPage,
  journal: JournalPage,
  wins: WinsPage,
  insights: InsightsPage,
  settings: SettingsPage,
  hard: HardPage,
};
export { PAGES };
