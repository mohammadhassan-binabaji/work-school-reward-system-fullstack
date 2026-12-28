<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import {
  Trophy,
  Users,
  ChevronLeft,
  Plus,
  Minus,
  Award,
  Crown,
  Medal,
  Calendar,
} from 'lucide-vue-next';
import { useAuthStore } from '../stores/auth';
import { useTheme } from '../composables/useTheme';
import OwlMascot from '../components/OwlMascot.vue';
import BottomSheet from '../components/BottomSheet.vue';
import ScrollableBezierChart from '../components/ScrollableBezierChart.vue';
import {
  api,
  toPersianDigits,
  formatNovin,
  formatJalaliDateTime,
  formatJalaliDate,
  formatAuditLogDescription,
  resolveStudentPointDelta,
  resolveFileUrl,
  getTierTheme,
  type DailySnapshot,
  type PointAuditLog,
  type StudentRankingView,
  type StudentBalancePoint,
  type StudentBalanceHistoryResponse,
} from '@student-reward/shared';

const authStore = useAuthStore();
const { resolvedTheme, isDark } = useTheme();

// State
const loading = ref(true);
const snapshotHistory = ref<DailySnapshot[]>([]);
const balanceHistory = ref<StudentBalancePoint[]>([]);
const hasMoreHistory = ref(false);
const nextHistoryCursor = ref<string | null>(null);
const loadingMoreHistory = ref(false);
const recentActivities = ref<PointAuditLog[]>([]);
const allActivities = ref<PointAuditLog[]>([]);
const activityFilter = ref<'all' | 'gain' | 'deduct'>('all');

// Leaderboard Modal State
const isLeaderboardOpen = ref(false);
const leaderboardTab = ref<'school' | 'class'>('school');
const schoolRankings = ref<StudentRankingView | null>(null);
const classRankings = ref<StudentRankingView | null>(null);
const loadingRankings = ref(false);
let rankingsRequestId = 0;

// Full Activities Modal State
const isActivitiesOpen = ref(false);
const loadingActivities = ref(false);

// Calculations
const currentPoints = computed(() => authStore.currentBalance);
const tier = computed(() => authStore.currentTier);
const nextTier = computed(() => authStore.nextTier);

// Calculate progress to next tier
const progressPercent = computed(() => {
  if (!tier.value) return 50;
  const current = currentPoints.value;
  const currentThreshold = tier.value.minPointsThreshold;

  if (!nextTier.value) {
    // If at max tier
    return 100;
  }

  const nextTarget = nextTier.value.minPointsThreshold;
  if (current >= nextTarget) return 100;
  const range = Math.max(1, nextTarget - currentThreshold);
  const gained = Math.max(0, current - currentThreshold);
  return Math.min(100, Math.max(5, Math.round((gained / range) * 100)));
});

const pointsToNextTier = computed(() => {
  if (!tier.value || !nextTier.value) return 0;
  return Math.max(0, nextTier.value.minPointsThreshold - currentPoints.value);
});

// Tier Themes & Visual Tokens
const currentTierTheme = computed(() => {
  return getTierTheme(tier.value?.themeId, tier.value?.tierNumber || 1, resolvedTheme.value);
});

const previousTierTheme = computed(() => {
  const currentTierNumber = tier.value?.tierNumber;
  if (currentTierNumber == null) return null;
  const previousTier = authStore.tierConfigurations.find(
    (configuredTier) => configuredTier.tierNumber === currentTierNumber - 1,
  );
  return previousTier
    ? getTierTheme(previousTier.themeId, previousTier.tierNumber, resolvedTheme.value)
    : null;
});

const nextTierTheme = computed(() => {
  if (!nextTier.value) {
    // If student is at max tier, fallback to current tier theme
    return currentTierTheme.value;
  }
  return getTierTheme(nextTier.value.themeId, nextTier.value.tierNumber, resolvedTheme.value);
});

// Motivational Message for Current Tier (Random on page load with fallback)
const activeMotivationalMessage = computed(() => {
  const messages = tier.value?.motivationalMessages;
  if (messages && messages.length > 0) {
    const randomIndex = Math.floor(Math.random() * messages.length);
    return messages[randomIndex];
  }
  return 'فوق‌العاده‌ای! به تلاشت ادامه بده...';
});

// Latest snapshot for rank fallback
const latestSnapshot = computed(() => {
  if (snapshotHistory.value.length === 0) return null;
  return snapshotHistory.value[snapshotHistory.value.length - 1];
});

const studentClassId = computed(() => authStore.user?.studentProfile?.classId ?? null);
const hasClass = computed(() => !!studentClassId.value);

const schoolRank = computed(
  () => schoolRankings.value?.selfRank?.rank ?? latestSnapshot.value?.schoolRank ?? null,
);

const schoolTotalStudents = computed(() => schoolRankings.value?.totalActiveStudents ?? null);

const classRank = computed(() => {
  if (!hasClass.value) return null;
  return classRankings.value?.selfRank?.rank ?? latestSnapshot.value?.classRank ?? null;
});

const classTotalStudents = computed(() => {
  if (!hasClass.value) return null;
  return classRankings.value?.totalActiveStudents ?? null;
});

const activeRankings = computed(() =>
  leaderboardTab.value === 'school' ? schoolRankings.value : classRankings.value,
);

// Load Initial Data
onMounted(async () => {
  await loadDashboardData();
});

async function loadDashboardData() {
  loading.value = true;
  try {
    const studentId = authStore.user?.id;
    if (!studentId) return;

    // Load 7-day snapshot history
    try {
      const history = await api.get<DailySnapshot[]>(
        `/rankings/students/${studentId}/snapshot-history`,
        { days: 7 },
      );
      snapshotHistory.value = history || [];
    } catch (e) {
      console.warn('Snapshot history not available yet');
    }

    // Load initial 14 balance history points for scrollable line chart
    try {
      const balanceRes = await api.get<StudentBalanceHistoryResponse>(
        `/rankings/students/${studentId}/balance-history`,
        { limit: 14 },
      );
      balanceHistory.value = balanceRes.data || [];
      hasMoreHistory.value = balanceRes.pagination?.hasMore ?? false;
      nextHistoryCursor.value = balanceRes.pagination?.nextCursor ?? null;
    } catch (e) {
      console.warn('Balance history not available yet');
    }

    // Load recent 3 activities
    try {
      const res = await api.get<{ data: PointAuditLog[]; total: number }>(
        '/reports/point-flow',
        { limit: 3, excludeActionType: 'REWARD_RECEIVE_COMPLETE' },
      );
      recentActivities.value = res.data || [];
    } catch (e) {
      console.warn('Point flow report failed');
    }

    // Pre-fetch school and class ranking overviews in parallel
    const classId = studentClassId.value;
    const [schoolResult, classResult] = await Promise.allSettled([
      api.get<StudentRankingView>('/rankings/school'),
      classId
        ? api.get<StudentRankingView>(`/rankings/class/${classId}`)
        : Promise.resolve(null),
    ]);

    if (schoolResult.status === 'fulfilled') {
      schoolRankings.value = schoolResult.value;
    } else {
      console.warn('School rankings failed');
    }

    if (classResult.status === 'fulfilled') {
      classRankings.value = classResult.value;
    } else {
      console.warn('Class rankings failed');
    }
  } finally {
    loading.value = false;
  }
}

async function loadMoreHistory() {
  if (loadingMoreHistory.value || !hasMoreHistory.value || !nextHistoryCursor.value) return;
  const studentId = authStore.user?.id;
  if (!studentId) return;

  loadingMoreHistory.value = true;
  try {
    const res = await api.get<StudentBalanceHistoryResponse>(
      `/rankings/students/${studentId}/balance-history`,
      { limit: 14, beforeDate: nextHistoryCursor.value },
    );
    if (res.data && res.data.length > 0) {
      // Prepend older history to the left
      balanceHistory.value = [...res.data, ...balanceHistory.value];
      hasMoreHistory.value = res.pagination.hasMore;
      nextHistoryCursor.value = res.pagination.nextCursor;
    } else {
      hasMoreHistory.value = false;
    }
  } catch (e) {
    console.error('Failed to load older balance history', e);
  } finally {
    loadingMoreHistory.value = false;
  }
}

async function openLeaderboard(tab: 'school' | 'class') {
  leaderboardTab.value = tab;
  isLeaderboardOpen.value = true;
  await fetchLeaderboard(tab);
}

async function fetchLeaderboard(tab: 'school' | 'class' = leaderboardTab.value) {
  const requestId = ++rankingsRequestId;

  if (tab === 'class' && !studentClassId.value) {
    loadingRankings.value = false;
    return;
  }

  loadingRankings.value = true;
  try {
    if (tab === 'school') {
      const sRank = await api.get<StudentRankingView>('/rankings/school');
      schoolRankings.value = sRank;
    } else {
      const classId = studentClassId.value;
      if (classId) {
        const cRank = await api.get<StudentRankingView>(`/rankings/class/${classId}`);
        classRankings.value = cRank;
      }
    }
  } catch (e) {
    console.error('Failed to load leaderboard', e);
  } finally {
    if (requestId === rankingsRequestId) {
      loadingRankings.value = false;
    }
  }
}

async function openFullActivities() {
  isActivitiesOpen.value = true;
  loadingActivities.value = true;
  try {
    const res = await api.get<{ data: PointAuditLog[]; total: number }>(
      '/reports/point-flow',
      { limit: 50, excludeActionType: 'REWARD_RECEIVE_COMPLETE' },
    );
    allActivities.value = res.data || [];
  } catch (e) {
    console.error('Failed to load full activities', e);
  } finally {
    loadingActivities.value = false;
  }
}

function getItemDelta(item: PointAuditLog): number {
  return resolveStudentPointDelta(item, authStore.user?.id);
}

const filteredActivities = computed(() => {
  if (activityFilter.value === 'gain') {
    return allActivities.value.filter((a) => getItemDelta(a) > 0);
  }
  if (activityFilter.value === 'deduct') {
    return allActivities.value.filter((a) => getItemDelta(a) < 0);
  }
  return allActivities.value;
});
</script>

<template>
  <div class="space-y-4 pb-24 pt-2">
    <!-- Card 1: Points Card (Dynamic Dual-Tier Themes) -->
    <div
      class="bg-card rounded-3xl px-5 py-2.5 relative overflow-hidden transition-all duration-500"
      :style="{
        border: `1.5px solid ${currentTierTheme.border}`,
        boxShadow: currentTierTheme.borderGlow,
      }"
    >
      <!-- Background Ambient Glow (Current Tier Ambient Blob) -->
      <div
        class="absolute -top-16 -right-16 w-36 h-36 rounded-full blur-2xl pointer-events-none transition-colors duration-500"
        :style="{
          backgroundColor: currentTierTheme.ambientBlob,
        }"
      ></div>

      <div class="flex items-center justify-between">
        <!-- Text & Status -->
        <div>
          <span class="text-xs font-semibold text-fg-muted">تعداد نوین شما</span>
          <div class="mt-1 flex items-baseline gap-2">
            <span class="text-4xl font-extrabold text-fg-primary tracking-tight">
              {{ toPersianDigits(currentPoints) }}
            </span>
            <span
              class="text-base font-bold transition-colors duration-500"
              :style="{ color: isDark ? currentTierTheme.primary : currentTierTheme.textLight }"
            >نوین</span>
          </div>

          <!-- Motivational note -->
          <p class="text-xs text-fg-secondary mt-2 font-medium">
            {{ activeMotivationalMessage }}
          </p>

          <!-- Remaining Points Text (Current Tier Color with bold Next Tier Name in Next Tier Color) or Max Tier Celebration -->
          <p
            v-if="nextTier"
            class="text-[11px] mt-2 font-medium transition-colors duration-500"
            :style="{ color: currentTierTheme.textLight }"
          >
            <span>{{ toPersianDigits(pointsToNextTier) }} نوین دیگر تا ارتقا به سطح </span>
            <span
              class="font-extrabold transition-colors duration-500"
              :style="{ color: nextTierTheme.textLight }"
            >
              {{ nextTier.name }}
            </span>
          </p>
          <p
            v-else
            class="text-[11px] mt-2 font-medium transition-colors duration-500"
            :style="{ color: currentTierTheme.textLight }"
          >
            شما به بالاترین سطح نوین دست یافته‌اید! 🎉
          </p>
        </div>

        <!-- Mascot & Circular Progress Gauge -->
        <div class="relative flex items-center justify-center shrink-0">
          <svg class="w-40 h-40 transform -rotate-90" viewBox="0 0 120 120">
            <!-- Background Ring Track (Previous Tier) & Inner Ring Fill (Current Tier) -->
            <circle
              cx="60"
              cy="60"
              r="52"
              :stroke="previousTierTheme?.ringTrack ?? (isDark ? '#1F2937' : '#E1EAF5')"
              stroke-width="5"
              :fill="currentTierTheme.ringFill"
              class="transition-colors duration-500"
            />
            <!-- Active Progress Arc (Current Tier Primary & Glow Drop-Shadow in dark mode) -->
            <circle
              cx="60"
              cy="60"
              r="52"
              :stroke="currentTierTheme.primary"
              stroke-width="5"
              stroke-linecap="round"
              fill="transparent"
              :stroke-dasharray="326.73"
              :stroke-dashoffset="326.73 - (326.73 * progressPercent) / 100"
              :style="
                isDark
                  ? { filter: `drop-shadow(0 0 6px ${currentTierTheme.border})` }
                  : undefined
              "
              class="transition-all duration-1000 ease-out"
            />
          </svg>

          <!-- Center Mascot -->
          <div class="absolute inset-0 flex items-center justify-center pointer-events-none">
            <OwlMascot size="sm" variant="cheering" />
          </div>
        </div>
      </div>
    </div>

    <!-- Card 2: Split Interactive Rank Cards (School right / Class left in RTL) -->
    <div class="grid grid-cols-2 gap-3 items-stretch">
      <!-- School Ranking Card -->
      <button
        type="button"
        class="min-w-0 w-full bg-card rounded-3xl p-3.5 sm:p-4 neon-border-green text-right cursor-pointer hover:bg-surface-hover active:scale-[0.98] transition-all relative overflow-hidden flex flex-col justify-between min-h-[104px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-focus"
        :aria-label="
          schoolRank !== null
            ? `مشاهده رتبه‌بندی کل مدرسه، رتبه شما ${toPersianDigits(schoolRank)}`
            : 'مشاهده رتبه‌بندی کل مدرسه'
        "
        @click="openLeaderboard('school')"
      >
        <div
          class="absolute -top-10 -left-10 w-24 h-24 bg-accent-green/15 dark:bg-neon-green/15 rounded-full blur-2xl pointer-events-none"
        ></div>

        <div class="relative flex items-center justify-between gap-1">
          <div class="flex items-center gap-1.5 min-w-0">
            <Trophy class="w-4 h-4 text-accent-green-text shrink-0" />
            <span class="text-[11px] sm:text-xs font-semibold text-fg-muted whitespace-nowrap truncate">
              رتبه در مدرسه
            </span>
          </div>
          <ChevronLeft class="w-4 h-4 text-accent-green-text/80 shrink-0" />
        </div>

        <div class="relative mt-3">
          <div
            v-if="loading && schoolRank === null"
            class="h-7 w-12 rounded-lg bg-surface-hover animate-pulse"
          ></div>
          <span
            v-else
            class="block text-2xl sm:text-3xl font-extrabold text-fg-primary leading-none tabular-nums"
          >
            {{ schoolRank !== null ? toPersianDigits(schoolRank) : '—' }}
          </span>

          <span
            v-if="schoolTotalStudents !== null"
            class="block text-[11px] font-medium text-fg-muted mt-1.5"
          >
            از {{ toPersianDigits(schoolTotalStudents) }} نفر
          </span>
          <div
            v-else-if="loading"
            class="h-3.5 w-16 rounded bg-surface-hover animate-pulse mt-1.5"
          ></div>
          <span
            v-else-if="schoolRank === null"
            class="block text-[11px] font-medium text-fg-subtle mt-1.5"
          >
            نامشخص
          </span>
        </div>
      </button>

      <!-- Class Ranking Card -->
      <button
        type="button"
        :disabled="!hasClass"
        :class="[
          'min-w-0 w-full rounded-3xl p-3.5 sm:p-4 text-right transition-all relative overflow-hidden flex flex-col justify-between min-h-[104px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-focus',
          hasClass
            ? 'bg-card neon-border-green cursor-pointer hover:bg-surface-hover active:scale-[0.98]'
            : 'bg-surface-disabled border border-line-default cursor-not-allowed',
        ]"
        :aria-label="
          !hasClass
            ? 'رتبه در کلاس: بدون کلاس'
            : classRank !== null
              ? `مشاهده رتبه‌بندی کلاس من، رتبه شما ${toPersianDigits(classRank)}`
              : 'مشاهده رتبه‌بندی کلاس من'
        "
        @click="hasClass && openLeaderboard('class')"
      >
        <div
          v-if="hasClass"
          class="absolute -top-10 -left-10 w-24 h-24 bg-accent-green/15 dark:bg-neon-green/15 rounded-full blur-2xl pointer-events-none"
        ></div>

        <div class="relative flex items-center justify-between gap-1">
          <div class="flex items-center gap-1.5 min-w-0">
            <Users
              :class="[
                'w-4 h-4 shrink-0',
                hasClass ? 'text-accent-green-text' : 'text-fg-disabled',
              ]"
            />
            <span
              :class="[
                'text-[11px] sm:text-xs font-semibold whitespace-nowrap truncate',
                hasClass ? 'text-fg-muted' : 'text-fg-disabled',
              ]"
            >
              رتبه در کلاس
            </span>
          </div>
          <ChevronLeft
            v-if="hasClass"
            class="w-4 h-4 text-accent-green-text/80 shrink-0"
          />
        </div>

        <div class="relative mt-3">
          <div
            v-if="hasClass && loading && classRank === null"
            class="h-7 w-12 rounded-lg bg-surface-hover animate-pulse"
          ></div>
          <span
            v-else
            :class="[
              'block text-2xl sm:text-3xl font-extrabold leading-none tabular-nums',
              hasClass ? 'text-fg-primary' : 'text-fg-disabled',
            ]"
          >
            {{ classRank !== null ? toPersianDigits(classRank) : '—' }}
          </span>

          <span
            v-if="!hasClass"
            class="block text-[11px] font-medium text-fg-disabled mt-1.5"
          >
            بدون کلاس
          </span>
          <span
            v-else-if="classTotalStudents !== null"
            class="block text-[11px] font-medium text-fg-muted mt-1.5"
          >
            از {{ toPersianDigits(classTotalStudents) }} نفر
          </span>
          <div
            v-else-if="loading"
            class="h-3.5 w-16 rounded bg-surface-hover animate-pulse mt-1.5"
          ></div>
          <span
            v-else-if="classRank === null"
            class="block text-[11px] font-medium text-fg-subtle mt-1.5"
          >
            نامشخص
          </span>
        </div>
      </button>
    </div>

    <!-- Card 3: Weekly Balance History Graph Card -->
    <div class="bg-card rounded-3xl p-5 neon-border-cyan relative overflow-hidden">
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-sm font-bold text-fg-primary flex items-center gap-2">
          <Calendar class="w-4 h-4 text-accent-cyan-text" />
          <span>تاریخچه هفتگی نوین</span>
        </h3>
        <span class="text-[11px] text-fg-muted">نمایش ۷ روزه (قابل پیمایش)</span>
      </div>

      <!-- Scrollable Bezier Line Chart -->
      <ScrollableBezierChart
        :balance-points="balanceHistory"
        :has-more="hasMoreHistory"
        :loading-more="loadingMoreHistory"
        @load-more="loadMoreHistory"
      />
    </div>

    <!-- Card 4: Latest Activities Card -->
    <div class="bg-card rounded-3xl p-5 neon-border-cyan relative overflow-hidden">
      <div class="flex items-center justify-between mb-4 border-b border-line-subtle/80 pb-3">
        <h3 class="text-sm font-bold text-fg-primary">آخرین فعالیت‌ها</h3>
        <button
          class="text-xs font-bold text-accent-cyan-text hover:text-fg-primary flex items-center gap-1 px-3 py-1 rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-focus"
          style="background-color: var(--accent-cyan-soft-bg)"
          @click="openFullActivities"
        >
          <span>بیشتر</span>
          <ChevronLeft class="w-3.5 h-3.5" />
        </button>
      </div>

      <!-- Activities List (3 items) -->
      <div v-if="recentActivities.length > 0" class="space-y-3">
        <div
          v-for="item in recentActivities"
          :key="item.id"
          class="flex items-center justify-between p-2.5 rounded-2xl bg-surface-well border border-line-subtle/60"
        >
          <div class="flex items-center gap-3">
            <div
              class="w-8 h-8 rounded-full flex items-center justify-center font-bold"
              :style="
                getItemDelta(item) >= 0
                  ? { backgroundColor: 'var(--status-success-bg-strong)', color: 'var(--status-success-fg)' }
                  : { backgroundColor: 'var(--status-danger-bg)', color: 'var(--status-danger-fg)' }
              "
            >
              <Plus v-if="getItemDelta(item) >= 0" class="w-4 h-4" />
              <Minus v-else class="w-4 h-4" />
            </div>
            <div>
              <p class="text-xs font-bold text-fg-primary line-clamp-1">
                {{ formatAuditLogDescription(item) }}
              </p>
              <span class="text-[10px] text-fg-muted block mt-0.5">
                {{ formatJalaliDateTime(item.createdAt) }}
              </span>
            </div>
          </div>

          <div
            :class="[
              'text-xs font-black tracking-wide',
              getItemDelta(item) >= 0 ? 'text-accent-green-text' : 'text-accent-red-text',
            ]"
          >
            {{ formatNovin(getItemDelta(item), { showSign: true }) }}
          </div>
        </div>
      </div>
      <div v-else class="text-center py-6 text-fg-subtle text-xs">
        هنوز فعالیتی ثبت نشده است.
      </div>
    </div>

    <!-- Bottom Sheet: Full Leaderboard Modal -->
    <BottomSheet
      :is-open="isLeaderboardOpen"
      title="رتبه‌بندی دانش‌آموزان"
      border-color="green"
      @close="isLeaderboardOpen = false"
    >
      <div class="space-y-5">
        <!-- Tabs: School vs Class -->
        <div class="flex p-1 bg-surface rounded-2xl border border-line-strong">
          <button
            :class="[
              'flex-1 py-2 text-xs font-bold rounded-xl transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-focus',
              leaderboardTab === 'school'
                ? 'bg-brand text-brand-on shadow-btn-primary'
                : 'text-fg-muted hover:text-fg-primary',
            ]"
            @click="leaderboardTab = 'school'; fetchLeaderboard('school')"
          >
            کل مدرسه
          </button>
          <button
            :class="[
              'flex-1 py-2 text-xs font-bold rounded-xl transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-focus',
              leaderboardTab === 'class'
                ? 'bg-brand text-brand-on shadow-btn-primary'
                : 'text-fg-muted hover:text-fg-primary',
            ]"
            @click="leaderboardTab = 'class'; fetchLeaderboard('class')"
          >
            کلاس من
          </button>
        </div>

        <div
          v-if="leaderboardTab === 'class' && !hasClass"
          class="py-12 text-center text-fg-subtle text-xs"
        >
          هنوز در کلاسی ثبت نشده‌اید.
        </div>

        <div
          v-else-if="loadingRankings && !activeRankings"
          class="py-12 text-center text-fg-muted text-xs"
        >
          در حال بارگذاری رتبه‌بندی...
        </div>

        <div
          v-else-if="activeRankings && !activeRankings.topStudents?.length && !activeRankings.selfRank"
          class="py-12 text-center text-fg-subtle text-xs"
        >
          هنوز اطلاعات رتبه‌بندی ثبت نشده است.
        </div>

        <div v-else-if="activeRankings" class="space-y-4">
          <!-- Top 3 Podium (Gamified) -->
          <div
            v-if="activeRankings.topStudents?.length"
            class="flex items-end justify-center gap-3 pt-6 pb-2"
          >
            <!-- 2nd Place -->
            <div
              v-if="activeRankings.topStudents[1]"
              class="flex flex-col items-center flex-1 max-w-[95px]"
            >
              <div class="relative mb-2">
                <div
                  class="w-12 h-12 rounded-full overflow-hidden shadow-md flex items-center justify-center"
                  style="box-shadow: 0 0 0 2px var(--podium-2-ring); background-color: var(--podium-2-avatar-bg)"
                >
                  <img
                    v-if="activeRankings.topStudents[1].imageUrl"
                    :src="resolveFileUrl(activeRankings.topStudents[1].imageUrl)"
                    :alt="activeRankings.topStudents[1].studentName"
                    class="w-full h-full object-cover"
                  />
                  <span v-else class="font-extrabold text-sm" style="color: var(--podium-2-avatar-fg)">
                    {{ activeRankings.topStudents[1].studentName?.[0] || '۲' }}
                  </span>
                </div>
                <span
                  class="absolute -bottom-1 -right-1 w-5 h-5 rounded-full font-black text-[10px] flex items-center justify-center shadow-sm"
                  style="background-color: var(--podium-2-badge-bg); color: var(--podium-2-badge-fg)"
                >
                  ۲
                </span>
              </div>
              <span class="text-[11px] font-bold text-fg-primary text-center line-clamp-1">
                {{ activeRankings.topStudents[1].studentName }}
              </span>
              <span class="text-[10px] text-fg-muted font-semibold mt-0.5">
                {{ toPersianDigits(activeRankings.topStudents[1].points) }} نوین
              </span>
              <div
                class="w-full h-16 rounded-t-xl mt-2 flex items-center justify-center"
                style="background: var(--podium-2-pedestal)"
              >
                <Medal class="w-5 h-5" style="color: var(--podium-2-icon)" />
              </div>
            </div>

            <!-- 1st Place (Center / Taller) -->
            <div
              v-if="activeRankings.topStudents[0]"
              class="flex flex-col items-center flex-1 max-w-[105px]"
            >
              <div class="relative mb-2">
                <div
                  class="w-14 h-14 rounded-full overflow-hidden shadow-neon-gold flex items-center justify-center"
                  style="box-shadow: 0 0 0 2px var(--podium-1-ring), var(--shadow-accent-gold); background-color: var(--podium-1-avatar-bg)"
                >
                  <img
                    v-if="activeRankings.topStudents[0].imageUrl"
                    :src="resolveFileUrl(activeRankings.topStudents[0].imageUrl)"
                    :alt="activeRankings.topStudents[0].studentName"
                    class="w-full h-full object-cover"
                  />
                  <span v-else class="font-black text-base" style="color: var(--podium-1-avatar-fg)">
                    {{ activeRankings.topStudents[0].studentName?.[0] || '۱' }}
                  </span>
                </div>
                <div
                  class="absolute -top-3.5 left-1/2 -translate-x-1/2"
                  style="color: var(--podium-1-crown); filter: var(--podium-1-crown-shadow)"
                >
                  <Crown class="w-5 h-5" />
                </div>
                <span
                  class="absolute -bottom-1 -right-1 w-5 h-5 rounded-full font-black text-[10px] flex items-center justify-center shadow-sm"
                  style="background-color: var(--podium-1-badge-bg); color: var(--podium-1-badge-fg)"
                >
                  ۱
                </span>
              </div>
              <span class="text-xs font-extrabold text-fg-primary text-center line-clamp-1">
                {{ activeRankings.topStudents[0].studentName }}
              </span>
              <span class="text-[11px] font-bold mt-0.5" style="color: var(--podium-1-points)">
                {{ toPersianDigits(activeRankings.topStudents[0].points) }} نوین
              </span>
              <div
                class="w-full h-24 rounded-t-xl mt-2 flex items-center justify-center shadow-neon-gold"
                style="background: var(--podium-1-pedestal)"
              >
                <Trophy class="w-6 h-6" style="color: var(--podium-1-icon)" />
              </div>
            </div>

            <!-- 3rd Place -->
            <div
              v-if="activeRankings.topStudents[2]"
              class="flex flex-col items-center flex-1 max-w-[95px]"
            >
              <div class="relative mb-2">
                <div
                  class="w-12 h-12 rounded-full overflow-hidden shadow-md flex items-center justify-center"
                  style="box-shadow: 0 0 0 2px var(--podium-3-ring); background-color: var(--podium-3-avatar-bg)"
                >
                  <img
                    v-if="activeRankings.topStudents[2].imageUrl"
                    :src="resolveFileUrl(activeRankings.topStudents[2].imageUrl)"
                    :alt="activeRankings.topStudents[2].studentName"
                    class="w-full h-full object-cover"
                  />
                  <span v-else class="font-extrabold text-sm" style="color: var(--podium-3-avatar-fg)">
                    {{ activeRankings.topStudents[2].studentName?.[0] || '۳' }}
                  </span>
                </div>
                <span
                  class="absolute -bottom-1 -right-1 w-5 h-5 rounded-full font-black text-[10px] flex items-center justify-center shadow-sm"
                  style="background-color: var(--podium-3-badge-bg); color: var(--podium-3-badge-fg)"
                >
                  ۳
                </span>
              </div>
              <span class="text-[11px] font-bold text-fg-primary text-center line-clamp-1">
                {{ activeRankings.topStudents[2].studentName }}
              </span>
              <span class="text-[10px] text-fg-muted font-semibold mt-0.5">
                {{ toPersianDigits(activeRankings.topStudents[2].points) }} نوین
              </span>
              <div
                class="w-full h-12 rounded-t-xl mt-2 flex items-center justify-center"
                style="background: var(--podium-3-pedestal)"
              >
                <Medal class="w-4 h-4" style="color: var(--podium-3-icon)" />
              </div>
            </div>
          </div>

          <!-- Self Rank Highlight Card -->
          <div
            v-if="activeRankings.selfRank"
            class="p-4 rounded-2xl border flex items-center justify-between"
            style="background-color: var(--brand-soft-bg); border-color: var(--brand-soft-border)"
          >
            <div class="flex items-center gap-3">
              <div class="w-9 h-9 rounded-xl bg-brand text-brand-on font-black flex items-center justify-center text-sm">
                {{ toPersianDigits(activeRankings.selfRank.rank) }}
              </div>
              <div>
                <span class="text-xs font-bold text-fg-primary">رتبه شما ({{ authStore.user?.firstName }} {{ authStore.user?.lastName }})</span>
                <span class="text-[10px] block" :style="{ color: isDark ? 'var(--status-success-fg)' : 'rgb(var(--accent-cyan-text))' }">
                  مجموع: {{ toPersianDigits(activeRankings.selfRank.points) }} نوین
                </span>
              </div>
            </div>
            <Award class="w-6 h-6" style="color: var(--brand-text)" />
          </div>
        </div>

        <div v-else class="py-12 text-center text-fg-subtle text-xs">
          در حال حاضر دریافت اطلاعات رتبه‌بندی ممکن نیست.
        </div>
      </div>
    </BottomSheet>

    <!-- Bottom Sheet: Full Activity History Modal -->
    <BottomSheet
      :is-open="isActivitiesOpen"
      title="تاریخچه کامل نوین"
      border-color="cyan"
      @close="isActivitiesOpen = false"
    >
      <div class="space-y-4">
        <!-- Filter Tabs -->
        <div class="flex p-1 bg-surface rounded-2xl border border-line-strong">
          <button
            :class="[
              'flex-1 py-1.5 text-xs font-bold rounded-xl transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-focus',
              activityFilter === 'all'
                ? 'bg-accent-cyan text-accent-cyan-on shadow-btn-cyan'
                : 'text-fg-muted hover:text-fg-primary',
            ]"
            @click="activityFilter = 'all'"
          >
            همه
          </button>
          <button
            :class="[
              'flex-1 py-1.5 text-xs font-bold rounded-xl transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-focus',
              activityFilter === 'gain'
                ? 'bg-accent-green text-accent-green-on shadow-btn-win'
                : 'text-fg-muted hover:text-fg-primary',
            ]"
            @click="activityFilter = 'gain'"
          >
            دریافتی‌ها (+)
          </button>
          <button
            :class="[
              'flex-1 py-1.5 text-xs font-bold rounded-xl transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-focus',
              activityFilter === 'deduct'
                ? 'bg-accent-red text-accent-red-on shadow-btn-danger'
                : 'text-fg-muted hover:text-fg-primary',
            ]"
            @click="activityFilter = 'deduct'"
          >
            کسورات (−)
          </button>
        </div>

        <!-- Activity History List -->
        <div v-if="loadingActivities" class="py-12 text-center text-fg-muted text-xs">
          در حال بارگذاری سوابق...
        </div>
        <div v-else-if="filteredActivities.length > 0" class="space-y-2.5">
          <div
            v-for="item in filteredActivities"
            :key="item.id"
            class="flex items-center justify-between p-3 rounded-2xl bg-surface-well border border-line-subtle"
          >
            <div class="flex items-center gap-3">
              <div
                class="w-8 h-8 rounded-full flex items-center justify-center font-bold shrink-0"
                :style="
                  getItemDelta(item) >= 0
                    ? { backgroundColor: 'var(--status-success-bg-strong)', color: 'var(--status-success-fg)' }
                    : { backgroundColor: 'var(--status-danger-bg)', color: 'var(--status-danger-fg)' }
                "
              >
                <Plus v-if="getItemDelta(item) >= 0" class="w-4 h-4" />
                <Minus v-else class="w-4 h-4" />
              </div>
              <div>
                <p class="text-xs font-bold text-fg-primary">
                  {{ formatAuditLogDescription(item) }}
                </p>
                <span class="text-[10px] text-fg-muted block mt-0.5">
                  {{ formatJalaliDateTime(item.createdAt) }}
                </span>
              </div>
            </div>

            <div
              :class="[
                'text-xs font-black shrink-0 mr-2',
                getItemDelta(item) >= 0 ? 'text-accent-green-text' : 'text-accent-red-text',
              ]"
            >
              {{ formatNovin(getItemDelta(item), { showSign: true }) }}
            </div>
          </div>
        </div>
        <div v-else class="py-12 text-center text-fg-subtle text-xs">
          موردی برای نمایش یافت نشد.
        </div>
      </div>
    </BottomSheet>
  </div>
</template>
