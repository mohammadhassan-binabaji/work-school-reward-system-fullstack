<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import {
  Gift,
  Star,
  CheckCircle2,
  Clock,
  Package,
  XCircle,
  AlertTriangle,
  RefreshCw,
} from 'lucide-vue-next';
import { useAuthStore } from '../stores/auth';
import BottomSheet from '../components/BottomSheet.vue';
import {
  api,
  toPersianDigits,
  formatNovin,
  resolveFileUrl,
  type Reward,
  type RewardRequest,
} from '@student-reward/shared';

const authStore = useAuthStore();

// State
const activeTab = ref<'active' | 'history'>('active');
const rewards = ref<Reward[]>([]);
const myRequests = ref<RewardRequest[]>([]);
const loading = ref(true);

// Detail / Redemption Modal State
const isDetailOpen = ref(false);
const selectedReward = ref<Reward | null>(null);
const isConfirming = ref(false);
const submitting = ref(false);
const redeemSuccess = ref(false);
const redeemError = ref<string | null>(null);

// History Detail Modal State (for declined reason & refund notice)
const isHistoryDetailOpen = ref(false);
const selectedRequest = ref<RewardRequest | null>(null);

const studentBalance = computed(() => authStore.currentBalance);

// Pending reward IDs to enforce duplicate pending request rule
const pendingRewardIds = computed(() => {
  const set = new Set<string>();
  myRequests.value.forEach((r) => {
    if (r.status === 'PENDING_TO_APPROVE' || r.status === 'PENDING_TO_RECEIVE') {
      set.add(r.rewardId);
    }
  });
  return set;
});

onMounted(async () => {
  await loadData();
});

async function loadData() {
  loading.value = true;
  try {
    const [rewardsList, requestsList] = await Promise.all([
      api.get<Reward[]>('/rewards'),
      api.get<RewardRequest[]>('/reward-requests'),
    ]);
    rewards.value = (rewardsList || [])
      .filter((r) => r.status === 'ACTIVE')
      .sort((a, b) => a.pointPrice - b.pointPrice);
    myRequests.value = requestsList || [];
  } catch (e) {
    console.error('Failed to load rewards data', e);
  } finally {
    loading.value = false;
  }
}

function openDetail(r: Reward) {
  selectedReward.value = r;
  isConfirming.value = false;
  redeemError.value = null;
  redeemSuccess.value = false;
  isDetailOpen.value = true;
}

function openHistoryDetail(req: RewardRequest) {
  selectedRequest.value = req;
  isHistoryDetailOpen.value = true;
}

async function confirmRedemption() {
  if (!selectedReward.value) return;

  submitting.value = true;
  redeemError.value = null;

  try {
    await api.post('/reward-requests', {
      rewardId: selectedReward.value.id,
    });

    redeemSuccess.value = true;
    await authStore.fetchMe();
    await loadData();

    setTimeout(() => {
      isDetailOpen.value = false;
    }, 1500);
  } catch (err: any) {
    redeemError.value = err.message || 'ثبت درخواست با خطا مواجه شد';
  } finally {
    submitting.value = false;
  }
}

// 4 Distinct Button States on Active Catalog Cards
function getButtonState(r: Reward): {
  disabled: boolean;
  label: string;
  className: string;
  style?: Record<string, string>;
} {
  if (r.inventoryQuantity !== null && r.inventoryQuantity <= 0) {
    return {
      disabled: true,
      label: 'ناموجود',
      className: 'bg-surface-disabled text-fg-disabled cursor-not-allowed border border-line',
    };
  }

  if (pendingRewardIds.value.has(r.id)) {
    return {
      disabled: true,
      label: 'در حال بررسی',
      className: 'cursor-not-allowed border',
      style: {
        backgroundColor: 'var(--status-info-bg)',
        color: 'var(--status-info-fg)',
        borderColor: 'var(--status-info-border)',
      },
    };
  }

  if (studentBalance.value < r.pointPrice) {
    return {
      disabled: true,
      label: 'نوین ناکافی',
      className: 'bg-surface-disabled text-fg-disabled cursor-not-allowed border border-line',
    };
  }

  return {
    disabled: false,
    label: 'دریافت',
    className:
      'bg-accent-green text-accent-green-on hover:bg-neon-green-light shadow-btn-win font-black active:translate-y-[1px]',
  };
}

function getRequestStatusBadge(status: string): {
  label: string;
  style: Record<string, string>;
  icon: any;
} {
  switch (status) {
    case 'PENDING_TO_APPROVE':
      return {
        label: 'در انتظار تایید',
        style: {
          backgroundColor: 'var(--status-info-bg)',
          color: 'var(--status-info-fg)',
          borderColor: 'var(--status-info-border)',
          boxShadow: 'var(--status-info-shadow)',
        },
        icon: Clock,
      };
    case 'PENDING_TO_RECEIVE':
      return {
        label: 'در انتظار دریافت',
        style: {
          backgroundColor: 'var(--status-info-solid-bg)',
          color: 'var(--status-info-solid-fg)',
          borderColor: 'var(--status-info-solid-border)',
          boxShadow: 'var(--status-info-solid-shadow)',
          fontWeight: '900',
        },
        icon: Package,
      };
    case 'COMPLETED':
      return {
        label: 'تحویل شده',
        style: {
          backgroundColor: 'var(--status-success-bg)',
          color: 'var(--status-success-fg)',
          borderColor: 'var(--status-success-border)',
          boxShadow: 'var(--status-success-shadow)',
        },
        icon: CheckCircle2,
      };
    case 'DECLINED':
      return {
        label: 'رد شده',
        style: {
          backgroundColor: 'var(--status-danger-bg)',
          color: 'var(--status-danger-fg)',
          borderColor: 'var(--status-danger-border)',
          boxShadow: 'var(--status-danger-shadow)',
        },
        icon: XCircle,
      };
    default:
      return {
        label: status,
        style: {
          backgroundColor: 'var(--status-neutral-bg)',
          color: 'var(--status-neutral-fg)',
          borderColor: 'var(--status-neutral-border)',
        },
        icon: Clock,
      };
  }
}

function getRequestCardBorder(status: string): string {
  if (status === 'DECLINED') return 'var(--status-danger-border)';
  if (status === 'COMPLETED') return 'var(--status-success-border)';
  return 'var(--status-info-border)';
}
</script>

<template>
  <div class="space-y-4 pb-24 pt-2">
    <!-- Header with Balance Pill Badge -->
    <div class="flex items-center justify-between px-1">
      <h2 class="text-base font-extrabold text-fg-primary flex items-center gap-2">
        <Gift class="w-5 h-5 text-accent-green-text" />
        <span>جوایز و پاداش‌ها</span>
      </h2>

      <!-- Balance Pill (1100 ★ نوین) -->
      <div
        class="bg-card border border-accent-gold/50 px-3.5 py-1.5 rounded-full flex items-center gap-1.5 shadow-neon-gold"
      >
        <span class="text-xs font-black text-fg-primary">
          {{ toPersianDigits(studentBalance) }}
        </span>
        <Star class="w-3.5 h-3.5 text-accent-gold-fill fill-current" />
        <span class="text-[11px] font-bold text-accent-gold-text">نوین</span>
      </div>
    </div>

    <!-- 2-Segment Tab Toggle: Active Awards vs History -->
    <div class="p-1 bg-surface rounded-2xl border border-line-strong/80 flex">
      <button
        :class="[
          'flex-1 py-2 text-xs font-bold rounded-xl transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-focus',
          activeTab === 'active'
            ? 'bg-brand text-brand-on shadow-btn-primary'
            : 'text-fg-muted hover:text-fg-primary',
        ]"
        @click="activeTab = 'active'"
      >
        جوایز فعال
      </button>

      <button
        :class="[
          'flex-1 py-2 text-xs font-bold rounded-xl transition-all relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-focus',
          activeTab === 'history'
            ? 'bg-brand text-brand-on shadow-btn-primary'
            : 'text-fg-muted hover:text-fg-primary',
        ]"
        @click="activeTab = 'history'"
      >
        <span>تاریخچه درخواست‌ها</span>
        <span
          v-if="myRequests.length > 0"
          :class="[
            'inline-block mr-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-extrabold',
            activeTab === 'history' ? 'bg-brand-on text-brand' : 'bg-surface-control text-fg-secondary',
          ]"
        >
          {{ toPersianDigits(myRequests.length) }}
        </span>
      </button>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="py-16 text-center text-fg-muted text-xs">
      در حال بارگذاری جوایز...
    </div>

    <!-- Tab 1: Active Awards (2-Column Grid) -->
    <div v-else-if="activeTab === 'active'">
      <div v-if="rewards.length > 0" class="grid grid-cols-2 gap-3">
        <div
          v-for="r in rewards"
          :key="r.id"
          class="bg-card rounded-3xl p-3.5 neon-border-green flex flex-col justify-between cursor-pointer hover:bg-surface-hover transition-all"
          @click="openDetail(r)"
        >
          <!-- Top Area: Image / Mascot & Badge -->
          <div>
            <div
              class="w-full h-28 rounded-2xl bg-surface-well border border-line-subtle flex items-center justify-center overflow-hidden relative mb-2.5"
            >
              <img
                v-if="r.imageUrl"
                :src="resolveFileUrl(r.imageUrl)"
                :alt="r.name"
                class="w-full h-full object-cover"
              />
              <div v-else class="flex flex-col items-center justify-center">
                <Gift class="w-10 h-10 opacity-60" style="color: var(--status-success-fg)" />
              </div>
            </div>

            <!-- Title (2-line clamp) -->
            <h3 class="text-xs font-extrabold text-fg-primary line-clamp-2 leading-snug min-h-[32px]">
              {{ r.name }}
            </h3>

            <div class="mt-2 flex items-center justify-between gap-1">
              <!-- Price with Star -->
              <div class="flex items-center gap-1 text-accent-gold-text text-xs font-extrabold">
                <Star class="w-3.5 h-3.5 text-accent-gold-fill fill-current" />
                <span>{{ formatNovin(r.pointPrice) }}</span>
              </div>

              <!-- Finite Inventory -->
              <span
                v-if="r.inventoryQuantity !== null"
                class="text-[10px] text-fg-muted whitespace-nowrap"
              >
                موجودی: {{ toPersianDigits(r.inventoryQuantity) }}
              </span>
            </div>
          </div>

          <!-- Bottom Pill Button -->
          <div class="mt-3 pt-2">
            <button
              :disabled="getButtonState(r).disabled"
              :class="[
                'w-full py-2 rounded-xl text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-focus',
                getButtonState(r).className,
              ]"
              :style="getButtonState(r).style"
              @click.stop="openDetail(r)"
            >
              {{ getButtonState(r).label }}
            </button>
          </div>
        </div>
      </div>

      <div v-else class="py-16 text-center text-fg-subtle text-xs">
        در حال حاضر جایزه فعالی در سامانه وجود ندارد.
      </div>
    </div>

    <!-- Tab 2: History (List of Requests) -->
    <div v-else-if="activeTab === 'history'">
      <div v-if="myRequests.length > 0" class="space-y-3">
        <div
          v-for="req in myRequests"
          :key="req.id"
          class="bg-card rounded-3xl p-4 border relative overflow-hidden shadow-arcade-card"
          :style="{ borderColor: getRequestCardBorder(req.status) }"
        >
          <div class="flex items-start justify-between gap-3">
            <div class="flex-1">
              <h3 class="text-xs font-extrabold text-fg-primary">
                {{ req.reward?.name || 'جایزه درخواست‌شده' }}
              </h3>

              <div class="mt-1.5 flex items-center gap-1 text-accent-gold-text text-xs font-bold">
                <Star class="w-3.5 h-3.5 text-accent-gold-fill fill-current" />
                <span>{{ formatNovin(req.priceAtRequest) }}</span>
              </div>
            </div>

            <!-- Semantic Status Badge -->
            <div
              class="px-3 py-1.5 rounded-2xl text-[11px] font-bold border flex items-center gap-1.5 shrink-0"
              :style="getRequestStatusBadge(req.status).style"
            >
              <component :is="getRequestStatusBadge(req.status).icon" class="w-3.5 h-3.5" />
              <span>{{ getRequestStatusBadge(req.status).label }}</span>
            </div>
          </div>

          <!-- Declined Preview Banner -->
          <button
            v-if="req.status === 'DECLINED'"
            type="button"
            class="group mt-3 w-full p-2 rounded-xl border text-[11px] flex items-center justify-between text-right transition-all hover:brightness-[var(--brightness-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-focus"
            style="background-color: var(--status-danger-bg); border-color: var(--status-danger-border); color: var(--status-danger-fg-soft)"
            @click="openHistoryDetail(req)"
          >
            <span>علت رد: {{ req.declineReason || 'نوین به حسابتان بازگردانده شد' }}</span>
            <span class="text-[10px] font-bold group-hover:underline group-focus-visible:underline">
              مشاهده جزییات ›
            </span>
          </button>
        </div>
      </div>

      <div v-else class="py-16 text-center text-fg-subtle text-xs">
        شما تاکنون جایزه‌ای درخواست نکرده‌اید.
      </div>
    </div>

    <!-- Bottom Sheet: Reward Detail & Confirmation Modal -->
    <BottomSheet
      :is-open="isDetailOpen"
      :title="selectedReward?.name || 'جزییات جایزه'"
      border-color="green"
      @close="isDetailOpen = false"
    >
      <div v-if="selectedReward" class="space-y-4">
        <!-- Full Image -->
        <div
          v-if="selectedReward.imageUrl"
          class="w-full rounded-2xl bg-surface-well border border-line-subtle overflow-hidden"
        >
          <img
            :src="resolveFileUrl(selectedReward.imageUrl)"
            :alt="selectedReward.name"
            class="block w-full h-auto object-contain"
          />
        </div>
        <div
          v-else
          class="w-full h-44 rounded-2xl bg-surface-well border border-line-subtle flex items-center justify-center"
        >
          <Gift class="w-16 h-16 opacity-60" style="color: var(--status-success-fg)" />
        </div>

        <!-- Price & Inventory Info -->
        <div class="flex items-center justify-between p-3 rounded-2xl bg-surface border border-line-strong">
          <div>
            <span class="text-[11px] text-fg-muted block">هزینه نوین:</span>
            <span class="text-sm font-extrabold text-accent-gold-text flex items-center gap-1 mt-0.5">
              <Star class="w-4 h-4 text-accent-gold-fill fill-current" />
              {{ formatNovin(selectedReward.pointPrice) }}
            </span>
          </div>

          <div class="text-left">
            <span class="text-[11px] text-fg-muted block">موجودی باقی‌مانده:</span>
            <span class="text-xs font-bold text-fg-primary mt-0.5 block">
              {{ selectedReward.inventoryQuantity !== null ? toPersianDigits(selectedReward.inventoryQuantity) : 'نامحدود' }}
            </span>
          </div>
        </div>

        <!-- Description -->
        <div>
          <h4 class="text-xs font-bold text-fg-secondary mb-1">توضیحات و نحوه دریافت:</h4>
          <p class="text-xs text-fg-muted leading-relaxed font-normal">
            {{ selectedReward.description || 'توضیحات خاصی برای این جایزه ثبت نشده است.' }}
          </p>
        </div>

        <!-- Confirmation Warning Box -->
        <div
          v-if="isConfirming"
          class="p-3.5 rounded-2xl border text-xs space-y-1.5"
          style="background-color: var(--status-warning-bg); border-color: var(--status-warning-border); color: var(--status-warning-fg-soft)"
        >
          <div class="flex items-center gap-2 font-bold">
            <AlertTriangle class="w-4 h-4 shrink-0" style="color: var(--status-warning-fg)" />
            <span>توجه: جایزه به نام شما پس از ثبت درخواست در مدرسه رزرو خواهد شد</span>
          </div>
          <p class="text-[11px] opacity-90 leading-relaxed">
            درخواست دریافت جایزه غیرقابل لغو توسط دانش‌آموز است. در صورت تایید مدیر، جایزه را به صورت فیزیکی تحویل خواهید گرفت.
          </p>
        </div>

        <!-- Alert messages -->
        <div
          v-if="redeemError"
          class="p-2.5 rounded-xl border text-xs"
          style="background-color: var(--status-danger-bg); border-color: var(--status-danger-border); color: var(--status-danger-fg)"
        >
          {{ redeemError }}
        </div>

        <div
          v-if="redeemSuccess"
          class="p-3 rounded-xl border text-xs text-center font-bold"
          style="background-color: var(--status-success-bg-strong); border-color: var(--status-success-border); color: var(--status-success-fg-soft)"
        >
          درخواست دریافت جایزه با موفقیت ثبت شد!
        </div>

        <!-- Action Button -->
        <template v-if="!redeemSuccess">
          <div v-if="!isConfirming">
            <button
              :disabled="getButtonState(selectedReward).disabled"
              :class="[
                'w-full py-3 rounded-2xl text-xs font-extrabold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-focus',
                getButtonState(selectedReward).className,
              ]"
              :style="getButtonState(selectedReward).style"
              @click="isConfirming = true"
            >
              {{ getButtonState(selectedReward).label }}
            </button>
          </div>

          <div v-else class="flex gap-2">
            <button
              :disabled="submitting"
              class="flex-1 py-3 rounded-2xl bg-accent-green text-accent-green-on font-black text-xs shadow-btn-win disabled:opacity-50 active:translate-y-[1px] flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-focus"
              @click="confirmRedemption"
            >
              <RefreshCw v-if="submitting" class="w-4 h-4 animate-spin" />
              <span>{{ submitting ? 'در حال ثبت...' : 'تایید نهایی و کسر نوین' }}</span>
            </button>
            <button
              class="px-4 py-3 rounded-2xl bg-surface-control text-fg-secondary hover:text-fg-primary hover:bg-surface-hover text-xs font-bold transition-colors"
              @click="isConfirming = false"
            >
              انصراف
            </button>
          </div>
        </template>
      </div>
    </BottomSheet>

    <!-- Bottom Sheet: Declined Explanation & Refund Notice Modal -->
    <BottomSheet
      :is-open="isHistoryDetailOpen"
      :title="selectedRequest?.reward?.name || 'جزییات درخواست رد شده'"
      border-color="red"
      @close="isHistoryDetailOpen = false"
    >
      <div v-if="selectedRequest" class="space-y-4">
        <!-- Rejection Explanation -->
        <div
          class="p-4 rounded-2xl border space-y-2"
          style="background-color: var(--status-danger-bg); border-color: var(--status-danger-border)"
        >
          <span class="text-[11px] font-bold block" style="color: var(--status-danger-fg)">
            علت رد درخواست توسط مدیر:
          </span>
          <p class="text-xs font-semibold text-fg-primary leading-relaxed">
            {{ selectedRequest.declineReason || 'دلیلی توسط مدیر ثبت نشده است.' }}
          </p>
        </div>

        <!-- Static Point Refund Notice -->
        <div class="p-4 rounded-2xl bg-surface border border-accent-cyan/40 flex items-center gap-3">
          <div
            class="w-10 h-10 rounded-xl text-accent-cyan-text flex items-center justify-center shrink-0"
            style="background-color: var(--accent-cyan-soft-bg)"
          >
            <CheckCircle2 class="w-5 h-5" />
          </div>
          <div>
            <h4 class="text-xs font-bold text-fg-primary">بازگشت خودکار نوین</h4>
            <p class="text-[11px] text-fg-secondary mt-0.5 leading-relaxed">
              نوین‌های کسر شده برای این درخواست به حساب شما بازگردانده شد.
            </p>
          </div>
        </div>

        <button
          class="w-full py-2.5 rounded-2xl bg-surface-control hover:bg-surface-hover text-fg-primary text-xs font-bold transition-colors"
          @click="isHistoryDetailOpen = false"
        >
          بستن
        </button>
      </div>
    </BottomSheet>
  </div>
</template>
