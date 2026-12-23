import Github from '@/assets/svg/Github';
import Google from '@/assets/svg/Google';
import Button from '@/components/ui/Button';
import Panel from '@/components/ui/Panel';
import TextField from '@/components/ui/TextField';

// Layout only: the backend has no login yet, so the buttons do nothing.
export default function LoginCard() {
  return (
    <Panel className="w-full max-w-[420px]">
      <div className="flex flex-col gap-4 p-3">
        <h1 className="font-pixel text-4xl">Login</h1>
        <TextField label="Email" type="email" autoComplete="email" />
        <TextField label="Password" type="password" autoComplete="current-password" />
        <Button>Login</Button>
        <div className="grid grid-cols-2 gap-3">
          <Button tone="ground">
            <Github className="size-5" /> GitHub
          </Button>
          <Button tone="ground">
            <Google className="size-4" /> Google
          </Button>
        </div>
      </div>
    </Panel>
  );
}
