<script lang="ts">
  interface Props {
    action: string;
    checking: boolean;
    onCheck: () => void;
    status: string;
    title: string;
  }

  let { action, checking, onCheck, status, title }: Props = $props();
</script>

<main class="starter">
  <h1>{title}</h1>
  <button type="button" onclick={onCheck} disabled={checking}>
    {checking ? 'Checking…' : action}
  </button>
  <p class="status" role="status">{status}</p>
</main>

<style>
  .starter {
    color-scheme: light dark;
    display: grid;
    gap: 1.25rem;
    justify-items: start;
    margin: 12vh auto;
    max-inline-size: 42rem;
    padding-inline: 1.5rem;
  }

  h1 {
    font-family: ui-sans-serif, system-ui, sans-serif;
    font-size: clamp(2rem, 5vw, 3rem);
    line-height: 1.1;
    margin: 0;
  }

  button {
    background: ButtonFace;
    border: 1px solid ButtonText;
    border-radius: 0.5rem;
    color: ButtonText;
    cursor: pointer;
    font: inherit;
    min-block-size: 2.75rem;
    padding: 0.5rem 1rem;
  }

  button:disabled {
    cursor: wait;
    opacity: 0.7;
  }

  .status {
    font-family: ui-sans-serif, system-ui, sans-serif;
    margin: 0;
    min-block-size: 1.5em;
  }
</style>
