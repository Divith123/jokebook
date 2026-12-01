<script lang="ts">
  import { StarterPanel } from '@product/ui';
  import { invoke } from '@tauri-apps/api/core';

  let checking = $state(false);
  let status = $state('Ready to check');

  async function checkHost() {
    checking = true;
    try {
      const result = await invoke<string>('health');
      status = result === 'ok' ? 'Desktop host is reachable' : 'Desktop host returned an error';
    } catch {
      status = 'Could not reach the desktop host';
    } finally {
      checking = false;
    }
  }
</script>

<svelte:head>
  <title>Desktop starter</title>
</svelte:head>

<StarterPanel
  action="Check desktop host"
  {checking}
  onCheck={checkHost}
  {status}
  title="Desktop starter"
/>
