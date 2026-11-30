<script lang="ts">
  let status = $state('Ready to check');

  async function checkApi() {
    status = 'Checking…';
    try {
      const response = await fetch('/api/health', { signal: AbortSignal.timeout(5000) });
      status = response.ok ? 'API is reachable' : 'API returned an error';
    } catch {
      status = 'Could not reach the API';
    }
  }
</script>

<svelte:head>
  <title>Product starter</title>
</svelte:head>

<main>
  <h1>Product starter</h1>
  <button type="button" onclick={checkApi} disabled={status === 'Checking…'}>Check API</button>
  <p role="status">{status}</p>
</main>
