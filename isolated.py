import os,sys,ctypes as c
s=c.CDLL('libseccomp.so.2')
s.seccomp_init.restype=c.c_void_p
ctx=c.c_void_p(s.seccomp_init(0x7fff0000))
for name in [b'socket',b'connect',b'bind',b'listen',b'ptrace']:
 nr=s.seccomp_syscall_resolve_name(name)
 if nr<0 or s.seccomp_rule_add(ctx,0x50001,nr,0):raise RuntimeError()
if s.seccomp_load(ctx):raise RuntimeError()
base=os.path.abspath('llama-b13725')
exe=base+'/llama-completion'
os.execve(exe,[exe,*sys.argv[1:]],dict(LD_LIBRARY_PATH=base,HOME=base,LANG='C.UTF-8'))
