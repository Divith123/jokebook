<script lang="ts">
  import { invoke } from '@tauri-apps/api/core';

  let status = $state('Ready to check');

  async function checkHost() {
    status = 'Checking…';
    try {
      const result = await invoke<string>('health');
      status = result === 'ok' ? 'Desktop host is reachable' : 'Desktop host returned an error';
    } catch {
      status = 'Could not reach the desktop host';
    }
  }
</script>

<svelte:head>
  <title>Desktop starter</title>
</svelte:head>

<main>
  <h1>Desktop starter</h1>
  <button type="button" onclick={checkHost} disabled={status === 'Checking…'}>Check desktop host</button>
  <p role="status">{status}</p>
</main>
