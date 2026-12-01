<script lang="ts">
  import { StarterPanel } from '@product/ui';

  let checking = $state(false);
  let status = $state('Ready to check');

  async function checkApi() {
    checking = true;
    try {
      const response = await fetch('/api/health', { signal: AbortSignal.timeout(5000) });
      status = response.ok ? 'API is reachable' : 'API returned an error';
    } catch {
      status = 'Could not reach the API';
    } finally {
      checking = false;
    }
  }
</script>

<svelte:head>
  <title>Product starter</title>
</svelte:head>

<StarterPanel
  action="Check API"
  {checking}
  onCheck={checkApi}
  {status}
  title="Product starter"
/>
