<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Bell, LogOut } from 'lucide-vue-next';
import { useAuthStore } from '../stores/auth';
import { useNotificationsStore } from '../stores/notifications';
import { toPersianDigits, resolveFileUrl } from '@student-reward/shared';
import StudentConfirmDialog from './StudentConfirmDialog.vue';
import ThemeSelector from './ThemeSelector.vue';

const router = useRouter();
const authStore = useAuthStore();
const notifStore = useNotificationsStore();
const isLogoutConfirmationOpen = ref(false);
const isLoggingOut = ref(false);

const studentName = computed(() => {
  if (!authStore.user) return 'دانش‌آموز';
  return `${authStore.user.firstName} ${authStore.user.lastName}`;
});

const tierLabel = computed(() => {
  const tier = authStore.currentTier;
  if (!tier) return 'سطح ۱';
  return `سطح ${toPersianDigits(tier.tierNumber)} (${tier.name})`;
});

async function confirmLogout() {
  if (isLoggingOut.value) return;

  isLoggingOut.value = true;
  try {
    await authStore.logout();
    await router.push('/login');
    isLogoutConfirmationOpen.value = false;
  } finally {
    isLoggingOut.value = false;
  }
}
</script>

<template>
  <header
    class="sticky top-0 z-40 bg-canvas/90 backdrop-blur-md border-b border-line-subtle pb-3 flex items-center justify-between gap-2"
    style="padding-top: calc(0.75rem + var(--safe-top)); padding-left: calc(1rem + var(--safe-left)); padding-right: calc(1rem + var(--safe-right))"
  >
    <!-- Right side: Student Profile Avatar & Info -->
    <div class="flex items-center gap-3 min-w-0">
      <div
        class="w-10 h-10 rounded-full p-[2px] shadow-sm overflow-hidden shrink-0"
        style="background: var(--grad-avatar-ring)"
      >
        <img
          v-if="authStore.user?.imageUrl"
          :src="resolveFileUrl(authStore.user.imageUrl)"
          :alt="studentName"
          class="w-full h-full rounded-full object-cover"
        />
        <div
          v-else
          class="w-full h-full rounded-full bg-card flex items-center justify-center font-bold text-sm text-brand dark:text-cyan-300"
        >
          {{ authStore.user?.firstName?.[0] || 'د' }}
        </div>
      </div>
      <div class="text-right min-w-0">
        <h2 class="text-sm font-bold text-fg-primary leading-tight truncate">
          {{ studentName }}
        </h2>
        <span
          class="inline-block mt-0.5 text-[11px] font-semibold px-2 py-0.5 rounded-full truncate max-w-full"
          style="background-color: var(--tier-chip-bg); color: var(--tier-chip-fg); border: 1px solid var(--tier-chip-border)"
        >
          {{ tierLabel }}
        </span>
      </div>
    </div>

    <!-- Left side: Theme, Notifications & Logout Actions -->
    <div class="flex items-center gap-2 shrink-0">
      <ThemeSelector />

      <button
        class="relative w-9 h-9 rounded-xl bg-surface border border-line-strong/60 text-fg-secondary hover:text-fg-primary hover:bg-surface-hover flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-focus"
        title="اعلان‌ها"
        aria-label="اعلان‌ها"
        @click="router.push('/notifications')"
      >
        <Bell class="w-4 h-4" />
        <span
          v-if="notifStore.unreadCount > 0"
          class="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-brand text-brand-on text-[10px] font-extrabold flex items-center justify-center shadow-neon-green"
        >
          {{ toPersianDigits(notifStore.unreadCount) }}
        </span>
      </button>

      <button
        class="w-9 h-9 rounded-xl bg-surface border border-line-strong/60 text-fg-muted hover:text-[var(--status-danger-fg)] hover:bg-surface-hover flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-focus"
        title="خروج از حساب"
        aria-label="خروج از حساب"
        @click="isLogoutConfirmationOpen = true"
      >
        <LogOut class="w-4 h-4" />
      </button>
    </div>
  </header>

  <StudentConfirmDialog
    :is-open="isLogoutConfirmationOpen"
    title="خروج از حساب کاربری"
    message="آیا مطمئنی می‌خواهی از حساب کاربری خارج شوی ؟"
    confirm-label="بله، خارج می‌شوم"
    :loading="isLoggingOut"
    @confirm="confirmLogout"
    @cancel="isLogoutConfirmationOpen = false"
  />
</template>
