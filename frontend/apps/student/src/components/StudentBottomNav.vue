<script setup lang="ts">
import { useRoute } from 'vue-router';
import { Gift, BookOpen, Trophy, Flag, Send } from 'lucide-vue-next';

const route = useRoute();

interface NavItem {
  title: string;
  path: string;
  icon: any;
  isCenter?: boolean;
}

const navItems: NavItem[] = [
  {
    title: 'جوایز',
    path: '/rewards',
    icon: Gift,
  },
  {
    title: 'کسب نوین',
    path: '/guidance',
    icon: BookOpen,
  },
  {
    title: 'رتبه‌بندی و پروفایل',
    path: '/',
    icon: Trophy,
    isCenter: true,
  },
  {
    title: 'چالش‌ها',
    path: '/challenges',
    icon: Flag,
  },
  {
    title: 'پیشنهاد فعالیت',
    path: '/proposals',
    icon: Send,
  },
];

function isActive(path: string): boolean {
  if (path === '/') return route.path === '/';
  return route.path.startsWith(path);
}
</script>

<template>
  <nav
    class="fixed inset-x-0 bottom-0 z-40 bg-elevated/95 backdrop-blur-lg pt-1 max-w-lg mx-auto shadow-arcade-nav"
    style="border-top: 1px solid var(--nav-border); padding-bottom: calc(0.25rem + var(--safe-bottom)); padding-left: calc(0.5rem + var(--safe-left)); padding-right: calc(0.5rem + var(--safe-right))"
  >
    <div class="flex items-center justify-around relative">
      <template v-for="item in navItems" :key="item.path">
        <!-- Central Raised Hexagon Item: Ranking & Profile -->
        <router-link
          v-if="item.isCenter"
          :to="item.path"
          class="relative -top-5 flex flex-col items-center group focus:outline-none focus-visible:ring-2 focus-visible:ring-line-focus rounded-2xl"
        >
          <div
            :class="[
              'w-[52px] h-[52px] rounded-2xl flex items-center justify-center transition-all duration-300 shadow-lg',
              isActive(item.path)
                ? 'text-brand-on scale-110'
                : 'bg-surface text-fg-muted border border-line-strong hover:text-fg-primary hover:bg-surface-hover',
            ]"
            :style="
              isActive(item.path)
                ? {
                    background: 'var(--grad-arcade-primary)',
                    boxShadow: 'var(--shadow-btn-primary)',
                  }
                : undefined
            "
          >
            <component :is="item.icon" class="w-6 h-6" />
          </div>
          <span
            :class="[
              'text-[10px] font-bold mt-1 px-2 py-0.5 rounded-full transition-colors whitespace-nowrap',
              isActive(item.path)
                ? 'font-black'
                : 'text-fg-muted group-hover:text-fg-secondary',
            ]"
            :style="
              isActive(item.path)
                ? { color: 'var(--brand-text)', backgroundColor: 'var(--brand-soft-bg)' }
                : undefined
            "
          >
            {{ item.title }}
          </span>
        </router-link>

        <!-- Standard Bottom Nav Items -->
        <router-link
          v-else
          :to="item.path"
          class="flex flex-col items-center py-1 px-1.5 rounded-xl transition-all duration-200 group focus:outline-none focus-visible:ring-2 focus-visible:ring-line-focus flex-1"
        >
          <div
            :class="[
              'p-1.5 rounded-xl transition-all',
              isActive(item.path)
                ? ''
                : 'text-fg-muted group-hover:text-fg-soft',
            ]"
            :style="
              isActive(item.path)
                ? {
                    color: 'var(--brand-text)',
                    backgroundColor: 'var(--brand-soft-bg)',
                    boxShadow: 'var(--shadow-nav-item)',
                  }
                : undefined
            "
          >
            <component :is="item.icon" class="w-5 h-5" />
          </div>
          <span
            :class="[
              'text-[10px] font-medium mt-0.5 text-center transition-colors truncate max-w-[64px]',
              isActive(item.path) ? 'font-bold' : 'text-fg-muted group-hover:text-fg-secondary',
            ]"
            :style="isActive(item.path) ? { color: 'var(--brand-text)' } : undefined"
          >
            {{ item.title }}
          </span>
        </router-link>
      </template>
    </div>
  </nav>
</template>
