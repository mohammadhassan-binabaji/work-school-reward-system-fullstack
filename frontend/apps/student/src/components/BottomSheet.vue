<script setup lang="ts">
import { watch, onUnmounted } from 'vue';
import { X } from 'lucide-vue-next';
import { registerBackHandler } from '../services/mobileNavigation';

interface Props {
  isOpen: boolean;
  title?: string;
  borderColor?: 'green' | 'red' | 'cyan' | 'gold' | 'default';
}

const props = withDefaults(defineProps<Props>(), {
  isOpen: false,
  title: '',
  borderColor: 'default',
});

const emit = defineEmits<{
  (e: 'close'): void;
}>();

let unregisterBack: (() => void) | null = null;

watch(
  () => props.isOpen,
  (open) => {
    if (typeof document !== 'undefined') {
      if (open) {
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = '';
      }
    }

    if (open) {
      if (!unregisterBack) {
        unregisterBack = registerBackHandler(() => {
          emit('close');
          return true;
        });
      }
    } else {
      if (unregisterBack) {
        unregisterBack();
        unregisterBack = null;
      }
    }
  },
  { immediate: true },
);

onUnmounted(() => {
  if (typeof document !== 'undefined') {
    document.body.style.overflow = '';
  }
  if (unregisterBack) {
    unregisterBack();
    unregisterBack = null;
  }
});

const borderStyles = {
  green: 'border-t-2 border-neon-green/60 shadow-[var(--shadow-sheet-green)]',
  red: 'border-t-2 border-neon-red/60 shadow-[var(--shadow-sheet-red)]',
  cyan: 'border-t-2 border-neon-cyan/60 shadow-[var(--shadow-sheet-cyan)]',
  gold: 'border-t-2 border-neon-gold/60 shadow-[var(--shadow-sheet-gold)]',
  default: 'border-t border-line-strong shadow-arcade-sheet',
};
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition-opacity duration-300 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-200 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="isOpen"
        class="fixed inset-0 z-50 backdrop-blur-md transition-all"
        style="background-color: var(--scrim-bg)"
        @click="emit('close')"
      ></div>
    </Transition>

    <Transition
      enter-active-class="transition-transform duration-300 ease-out"
      enter-from-class="translate-y-full"
      enter-to-class="translate-y-0"
      leave-active-class="transition-transform duration-200 ease-in"
      leave-from-class="translate-y-0"
      leave-to-class="translate-y-full"
    >
      <div
        v-if="isOpen"
        :class="[
          'fixed inset-x-0 bottom-0 z-50 max-h-[90vh] flex flex-col bg-elevated rounded-t-3xl max-w-lg mx-auto',
          borderStyles[props.borderColor],
        ]"
        role="dialog"
        aria-modal="true"
        :aria-label="title || 'پنجره محاوره‌ای'"
        dir="rtl"
      >
        <!-- Top Drag Handle -->
        <div class="pt-3 pb-2 flex justify-center cursor-pointer" @click="emit('close')">
          <div class="w-12 h-1.5 bg-line-handle rounded-full"></div>
        </div>

        <!-- Header -->
        <div class="flex items-center justify-between px-5 py-3 border-b border-line-subtle">
          <h3 class="text-base font-bold text-fg-primary tracking-wide">
            {{ title }}
          </h3>
          <button
            class="w-8 h-8 rounded-full bg-surface text-fg-muted hover:text-fg-primary hover:bg-surface-hover flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-focus"
            @click="emit('close')"
          >
            <X class="w-4 h-4" />
          </button>
        </div>

        <!-- Scrollable Content -->
        <div
          class="flex-1 overflow-y-auto px-5 py-4 overscroll-contain"
          :style="!$slots.footer ? { paddingBottom: 'calc(1rem + var(--safe-bottom))' } : undefined"
        >
          <slot></slot>
        </div>

        <!-- Optional Footer / Action Area -->
        <div
          v-if="$slots.footer"
          class="p-4 border-t border-line-subtle bg-surface-subtle rounded-b-none"
          style="padding-bottom: calc(1rem + var(--safe-bottom))"
        >
          <slot name="footer"></slot>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
