#!/bin/sh
# prints the 16 ANSI colors used by terminal.ansi* plus a few styled lines
names="black red green yellow blue magenta cyan white"
i=0
for n in $names; do
  printf '\033[3%dm%-8s\033[0m \033[9%dm%-8s\033[0m \033[4%dm  \033[0m\033[10%dm  \033[0m\n' $i $n $i "bright" $i $i
  i=$((i + 1))
done
printf '\033[1mbold\033[0m \033[2mdim\033[0m \033[3mitalic\033[0m \033[4munderline\033[0m \033[7minverse\033[0m\n'
printf 'plain text: the quick brown fox jumps over the lazy dog\n'
