# Bilingual Mini Language

An educational C++ command processor that accepts a small set of English and Roman Urdu commands and translates supported statements into readable C++-style output.

## Examples

| Command | Purpose |
|---|---|
| `add 10 and 20` | Addition |
| `subtract 5 from 20` | Subtraction |
| `10 aur 20 add karo` | Roman Urdu-style addition |
| `set score to 100` | Assignment |
| `score ko 100 set karo` | Roman Urdu-style assignment |
| `print hello world` | Output |
| `hello duniya print karo` | Roman Urdu-style output |

## Build

Requires a C++17 compiler.

```bash
g++ -std=c++17 -Wall -Wextra -pedantic main.cpp -o bilingual
./bilingual
```

## How it works

1. Tokenization splits the input into normalized words.
2. Parsing recognizes supported command patterns.
3. Validation checks operands and required keywords.
4. Code generation produces readable output.

## Scope

This is a learning project, not a production compiler. It does not execute generated code and currently supports only a deliberately small grammar. Nested expressions, operator precedence, a symbol table, and a full abstract syntax tree are future improvements.
