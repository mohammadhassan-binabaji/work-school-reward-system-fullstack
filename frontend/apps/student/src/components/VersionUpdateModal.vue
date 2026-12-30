<script setup lang="ts">
import { computed, ref, watch, type Component } from 'vue';
import {
  AlertTriangle,
  ChevronRight,
  Download,
  RefreshCw,
  ShieldAlert,
  ShoppingBag,
  Store,
  X,
} from 'lucide-vue-next';
import BottomSheet from './BottomSheet.vue';
import { useVersionStore } from '../stores/version';
import type { UpdateChannelId } from '../services/versionService';

type ChannelPresentation = {
  label: string;
  icon: Component;
  style: {
    color: string;
    borderColor: string;
    backgroundColor: string;
  };
};

const channelPresentation: Record<UpdateChannelId, ChannelPresentation> = {
  cafeBazaar: {
    label: 'کافه‌بازار',
    icon: Store,
    style: {
      color: 'var(--status-success-fg)',
      borderColor: 'var(--status-success-border)',
      backgroundColor: 'var(--status-success-bg)',
    },
  },
  myket: {
    label: 'مایکت',
    icon: ShoppingBag,
    style: {
      color: 'var(--status-violet-fg)',
      borderColor: 'var(--status-violet-border)',
      backgroundColor: 'var(--status-violet-bg)',
    },
  },
  direct: {
    label: 'دریافت مستقیم',
    icon: Download,
    style: {
      color: 'rgb(var(--accent-cyan-text))',
      borderColor: 'var(--accent-cyan-soft-border)',
      backgroundColor: 'var(--accent-cyan-soft-bg)',
    },
  },
};

const versionStore = useVersionStore();
const isMandatory = computed(() => versionStore.isMandatoryUpdate);
const isOptional = computed(() => versionStore.isOptionalUpdate);
const hasError = computed(() => versionStore.hasError && !versionStore.isChecking);
const result = computed(() => versionStore.result);
const releaseNotes = computed(() => result.value?.releaseNotes ?? []);
const channels = computed(() => result.value?.channels ?? []);

const isOptionalSheetOpen = ref(false);
const optionalSheetStep = ref<'notes' | 'channels'>('notes');
const mandatoryStep = ref<'notes' | 'channels'>('notes');

watch(isMandatory, (active) => {
  if (active) {
    mandatoryStep.value = 'notes';
  }
});

const optionalSheetTitle = computed(() =>
  optionalSheetStep.value === 'notes' ? 'جزئیات به‌روزرسانی' : 'انتخاب محل دریافت',
);

function openOptionalSheet() {
  optionalSheetStep.value = 'notes';
  isOptionalSheetOpen.value = true;
}

function closeOptionalSheet() {
  isOptionalSheetOpen.value = false;
  optionalSheetStep.value = 'notes';
}

function onDismissOptional() {
  closeOptionalSheet();
  versionStore.dismissOptionalUpdate();
}

function onSelectChannel(channelId: UpdateChannelId) {
  versionStore.performUpdate(channelId);
}

function onRetry() {
  void versionStore.checkVersion();
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="isMandatory"
      class="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-canvas dark:bg-scrim px-5 text-center"
      style="padding-top: calc(1.25rem + var(--safe-top)); padding-bottom: calc(1.25rem + var(--safe-bottom))"
      dir="rtl"
    >
      <section
        class="max-h-[92vh] w-full max-w-sm overflow-y-auto rounded-3xl border-2 border-accent-red/60 bg-elevated p-6 shadow-[var(--shadow-modal-force)]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mandatory-update-title"
      >
        <div class="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-accent-red/40 bg-accent-red/10 text-accent-red-text shadow-[var(--shadow-icon-danger)]">
          <ShieldAlert class="h-9 w-9" />
        </div>

        <template v-if="mandatoryStep === 'notes'">
          <h2 id="mandatory-update-title" class="mb-2 text-xl font-bold text-fg-primary">
            به‌روزرسانی الزامی برنامه
          </h2>
          <p class="mb-4 text-sm leading-relaxed text-fg-secondary">
            {{
              result?.message ||
              'برای ادامه استفاده از سامانه پاداش دانش‌آموزی، نصب نسخه جدید الزامی است.'
            }}
          </p>

          <div class="mb-4 flex w-full justify-around rounded-xl border border-line-subtle bg-canvas p-3 text-xs">
            <div class="text-fg-muted">
              نسخه فعلی شما:
              <span class="mt-1 block font-mono font-bold text-accent-red-text">
                {{ result?.installedVersion }}
              </span>
            </div>
            <div class="w-px bg-line-subtle"></div>
            <div class="text-fg-muted">
              حداقل نسخه مجاز:
              <span class="mt-1 block font-mono font-bold text-accent-green-text">
                {{ result?.minimumVersion }}
              </span>
            </div>
            <div class="w-px bg-line-subtle"></div>
            <div class="text-fg-muted">
              نسخه قابل دریافت:
              <span class="mt-1 block font-mono font-bold text-accent-cyan-text">
                {{ result?.latestVersion }}
              </span>
            </div>
          </div>

          <details class="mb-5 rounded-xl border border-line-subtle bg-canvas text-right">
            <summary class="cursor-pointer rounded-xl px-4 py-3 text-sm font-bold text-accent-cyan-text">
              یادداشت انتشار
            </summary>
            <div class="space-y-4 px-4 pb-4 text-sm leading-6 text-fg-secondary">
              <p v-if="releaseNotes.length === 0" class="text-fg-muted">
                برای این نسخه یادداشت انتشاری ثبت نشده است.
              </p>
              <section v-for="release in releaseNotes" :key="release.version">
                <h3 class="mb-1 font-mono text-xs font-bold text-accent-cyan-text">
                  نسخه {{ release.version }}
                </h3>
                <ul class="list-inside list-disc space-y-1">
                  <li v-for="(note, index) in release.notes" :key="`${release.version}-${index}`">
                    {{ note }}
                  </li>
                </ul>
              </section>
            </div>
          </details>

          <button
            type="button"
            class="flex w-full items-center justify-center gap-2 rounded-xl bg-accent-red px-4 py-3.5 text-sm font-bold text-accent-red-on shadow-btn-danger transition-all hover:brightness-[var(--brightness-hover)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-focus"
            @click="mandatoryStep = 'channels'"
          >
            <Download class="h-5 w-5" />
            <span>انتخاب محل دریافت</span>
          </button>
        </template>

        <template v-else>
          <div class="mb-5 flex items-center justify-between">
            <button
              type="button"
              class="rounded-lg p-2 text-fg-muted transition-colors hover:text-fg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-focus"
              aria-label="بازگشت به یادداشت انتشار"
              @click="mandatoryStep = 'notes'"
            >
              <ChevronRight class="h-5 w-5" />
            </button>
            <h2 id="mandatory-update-title" class="text-base font-bold text-fg-primary">
              انتخاب محل دریافت
            </h2>
            <span class="w-9"></span>
          </div>
          <p class="mb-4 text-sm text-fg-secondary">
            نسخه {{ result?.latestVersion }} را از یکی از مسیرهای زیر دریافت کنید.
          </p>
          <div class="space-y-3">
            <button
              v-for="channel in channels"
              :key="channel.id"
              type="button"
              class="flex w-full items-center gap-3 rounded-xl border bg-canvas p-4 text-right transition-all hover:brightness-[var(--brightness-hover)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-focus"
              :style="{
                borderColor: channelPresentation[channel.id].style.borderColor,
                color: channelPresentation[channel.id].style.color,
              }"
              @click="onSelectChannel(channel.id)"
            >
              <span
                class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
                :style="{
                  backgroundColor: channelPresentation[channel.id].style.backgroundColor,
                  borderColor: channelPresentation[channel.id].style.borderColor,
                }"
              >
                <component :is="channelPresentation[channel.id].icon" class="h-5 w-5" />
              </span>
              <span class="flex-1 font-bold text-fg-primary">
                {{ channelPresentation[channel.id].label }}
              </span>
              <ChevronRight class="h-5 w-5 rotate-180 text-fg-muted" />
            </button>
          </div>
        </template>
      </section>
    </div>
  </Teleport>

  <Teleport to="body">
    <div
      v-if="isOptional && !isMandatory"
      class="fixed inset-x-4 z-40 mx-auto max-w-md rounded-2xl border border-accent-cyan/40 bg-elevated/95 p-4 shadow-[var(--shadow-toast-cyan)] backdrop-blur-md"
      style="bottom: calc(5rem + var(--safe-bottom))"
      dir="rtl"
    >
      <div class="flex items-start gap-3">
        <div
          class="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border text-accent-cyan-text"
          style="background-color: var(--accent-cyan-soft-bg); border-color: var(--accent-cyan-soft-border)"
        >
          <Download class="h-5 w-5" />
        </div>
        <div class="flex-1">
          <div class="flex items-center justify-between">
            <h2 class="text-sm font-bold text-fg-primary">نسخه جدید در دسترس است</h2>
            <button
              type="button"
              class="p-1 text-fg-muted hover:text-fg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-focus rounded-lg"
              aria-label="بستن اعلان به‌روزرسانی"
              @click="onDismissOptional"
            >
              <X class="h-4 w-4" />
            </button>
          </div>
          <p class="mt-1 text-xs text-fg-secondary">
            نسخه {{ result?.latestVersion }} منتشر شده است.
          </p>
          <div class="mt-3 flex gap-2">
            <button
              type="button"
              class="flex items-center gap-1.5 rounded-lg bg-accent-cyan px-3 py-1.5 text-xs font-bold text-accent-cyan-on transition-all hover:brightness-[var(--brightness-hover)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-focus"
              @click="openOptionalSheet"
            >
              <Download class="h-3.5 w-3.5" />
              <span>جزئیات و به‌روزرسانی</span>
            </button>
            <button
              type="button"
              class="rounded-lg bg-surface px-3 py-1.5 text-xs text-fg-secondary transition-colors hover:text-fg-primary hover:bg-surface-hover"
              @click="onDismissOptional"
            >
              بعداً
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>

  <BottomSheet
    :is-open="isOptionalSheetOpen"
    :title="optionalSheetTitle"
    border-color="cyan"
    @close="closeOptionalSheet"
  >
    <div v-if="optionalSheetStep === 'notes'" dir="rtl">
      <p class="mb-4 text-sm leading-6 text-fg-secondary">
        نسخه {{ result?.latestVersion }} در دسترس است.
      </p>
      <details class="rounded-xl border border-line-subtle bg-canvas text-right">
        <summary class="cursor-pointer px-4 py-3 text-sm font-bold text-accent-cyan-text">
          یادداشت انتشار
        </summary>
        <div class="space-y-4 px-4 pb-4 text-sm leading-6 text-fg-secondary">
          <p v-if="releaseNotes.length === 0" class="text-fg-muted">
            برای این نسخه یادداشت انتشاری ثبت نشده است.
          </p>
          <section v-for="release in releaseNotes" :key="release.version">
            <h3 class="mb-1 font-mono text-xs font-bold text-accent-cyan-text">
              نسخه {{ release.version }}
            </h3>
            <ul class="list-inside list-disc space-y-1">
              <li v-for="(note, index) in release.notes" :key="`${release.version}-${index}`">
                {{ note }}
              </li>
            </ul>
          </section>
        </div>
      </details>
    </div>

    <div v-else class="space-y-3" dir="rtl">
      <p class="mb-4 text-sm leading-6 text-fg-secondary">
        نسخه {{ result?.latestVersion }} را از یکی از مسیرهای زیر دریافت کنید.
      </p>
      <button
        v-for="channel in channels"
        :key="channel.id"
        type="button"
        class="flex w-full items-center gap-3 rounded-xl border bg-canvas p-4 text-right transition-all hover:brightness-[var(--brightness-hover)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-focus"
        :style="{
          borderColor: channelPresentation[channel.id].style.borderColor,
          color: channelPresentation[channel.id].style.color,
        }"
        @click="onSelectChannel(channel.id)"
      >
        <span
          class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
          :style="{
            backgroundColor: channelPresentation[channel.id].style.backgroundColor,
            borderColor: channelPresentation[channel.id].style.borderColor,
          }"
        >
          <component :is="channelPresentation[channel.id].icon" class="h-5 w-5" />
        </span>
        <span class="flex-1 font-bold text-fg-primary">
          {{ channelPresentation[channel.id].label }}
        </span>
        <ChevronRight class="h-5 w-5 rotate-180 text-fg-muted" />
      </button>
    </div>

    <template #footer>
      <button
        v-if="optionalSheetStep === 'notes'"
        type="button"
        class="w-full rounded-xl bg-accent-cyan px-4 py-3 text-sm font-bold text-accent-cyan-on shadow-btn-cyan transition-all hover:brightness-[var(--brightness-hover)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-focus"
        @click="optionalSheetStep = 'channels'"
      >
        انتخاب محل دریافت
      </button>
      <button
        v-else
        type="button"
        class="w-full rounded-xl border border-line-control bg-surface-control px-4 py-3 text-sm font-bold text-fg-soft transition-colors hover:bg-surface-hover"
        @click="optionalSheetStep = 'notes'"
      >
        بازگشت به یادداشت‌ها
      </button>
    </template>
  </BottomSheet>

  <Teleport to="body">
    <div
      v-if="hasError && !isMandatory"
      class="fixed inset-x-4 z-40 mx-auto flex max-w-md items-center justify-between rounded-xl border p-3 text-xs shadow-lg"
      style="top: calc(0.75rem + var(--safe-top)); background-color: var(--status-warning-bg-banner); border-color: var(--status-warning-border-banner); color: var(--status-warning-fg-banner)"
      dir="rtl"
    >
      <div class="flex items-center gap-2">
        <AlertTriangle class="h-4 w-4 shrink-0" style="color: var(--status-warning-fg)" />
        <span>عدم دسترسی به سرور نسخه.</span>
      </div>
      <button
        type="button"
        class="flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium transition-colors hover:brightness-[var(--brightness-hover)]"
        style="background-color: var(--status-warning-btn-bg); color: var(--status-warning-btn-fg)"
        @click="onRetry"
      >
        <RefreshCw class="h-3 w-3" />
        <span>تلاش مجدد</span>
      </button>
    </div>
  </Teleport>
</template>
