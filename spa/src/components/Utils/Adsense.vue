<template>
  <div v-if="!disabled" :ref="setRef" class="mb-3 w-100"
    :style="{ margin: 'auto', overflow: mode === 'horizontal_fix' ? 'hidden' : undefined }">
    <ins v-if="mode === 'auto'" class="adsbygoogle"
      style="display:block; margin:auto;width: 195px;"
      :data-ad-client="adsense_key"
      :data-ad-slot="adsense_tag_vert_key"
      data-ad-format="auto"
      data-full-width-responsive="true">
    </ins>

    <ins v-if="mode === 'horizontal_fix'" class="adsbygoogle mt-2"
      style="display:block;width:100%;max-width:728px;height:100px;margin:auto;"
      :data-ad-client="adsense_key"
      :data-ad-slot="adsense_tag_horiz_fix_key"
      data-ad-format="auto"
      data-full-width-responsive="false">
    </ins>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import type { PropType } from 'vue';

import { IOS_APP_USER_AGENT } from '@/config/config';

const ADSENSE_SCRIPT_SRC = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';

type AdsByGoogle = Array<object> & { requestNonPersonalizedAds?: number };

function adsByGoogle(): AdsByGoogle {
  const w = window as unknown as { adsbygoogle?: AdsByGoogle };
  w.adsbygoogle = w.adsbygoogle || [];
  return w.adsbygoogle;
}

// adsbygoogle.js is loaded once per page: the component is mounted again at each navigation
// between the views that show an ad, and each mount used to add another copy of the script
function loadAdsenseScriptOnce(client: string): void {
  if (document.querySelector(`script[src^="${ADSENSE_SCRIPT_SRC}"]`) !== null) {
    return;
  }

  const script = document.createElement('script');
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.src = `${ADSENSE_SCRIPT_SRC}?client=${client}`;
  document.head.appendChild(script);

  adsByGoogle().requestNonPersonalizedAds = 0;
}

export default defineComponent({
  props: {
    mode: {
      type: String as PropType<string>,
      default: 'auto',
      required: false
    },
  },
  data(): {
    adsense_key: string,
    adsense_tag_vert_key: string,
    adsense_tag_horiz_fix_key: string,
    tagRef: HTMLElement|null,
    disabled: boolean,
    pushTimer: number|null,
  } {
    return {
      // no ads in ios app
      disabled: navigator.userAgent.includes(IOS_APP_USER_AGENT),
      // @ts-expect-error defined on global scope
      // eslint-disable-next-line no-undef
      adsense_key,
      // @ts-expect-error defined on global scope
      // eslint-disable-next-line no-undef
      adsense_tag_vert_key,
      // @ts-expect-error defined on global scope
      // eslint-disable-next-line no-undef
      adsense_tag_horiz_fix_key,
      tagRef: null,
      pushTimer: null,
    };
  },
  mounted() {
    // @ts-expect-error defined on global scope
    // eslint-disable-next-line no-undef
    if (appEnv !== 'prod' || this.disabled) {
      return;
    }

    loadAdsenseScriptOnce(this.adsense_key);

    // one push per mounted slot (the <ins> is new at each mount)
    this.pushTimer = window.setTimeout(() => {
      this.pushTimer = null;
      const ins = (this.tagRef?.querySelector('ins.adsbygoogle') ?? null) as HTMLElement | null;

      // hidden on this device (display:none parent) or already processed: no push, so no unfillable request
      if (ins === null || ins.offsetWidth === 0 || ins.hasAttribute('data-adsbygoogle-status')) {
        return;
      }

      try {
        adsByGoogle().push({});
      } catch (error) {
        console.warn(error);
      }
    }, 500);
  },
  beforeUnmount() {
    // left the view before the push: it would fill another slot, or fail
    if (this.pushTimer !== null) {
      window.clearTimeout(this.pushTimer);
      this.pushTimer = null;
    }
  },
  methods: {
    setRef(el: HTMLElement) {
      if (el) {
        this.tagRef = el;
      }
    },
  }
});
</script>
