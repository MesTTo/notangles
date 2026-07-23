#!/bin/bash

set -eu

script_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
cd "$script_dir"

cp ./autotimetabler.proto ./src/proto/autotimetabler.proto
cp ./autotimetabler.proto ../auto_server/autotimetabler.proto

npx grpc_tools_node_protoc --js_out=import_style=commonjs,binary:./src/proto --grpc_out=grpc_js:./src/proto -I ./ ./autotimetabler.proto
npx grpc_tools_node_protoc --plugin=protoc-gen-ts=./node_modules/.bin/protoc-gen-ts --ts_out=service=grpc-node,mode=grpc-js:./src/proto -I ./ ./autotimetabler.proto
npx prettier --write ./src/proto/*.d.ts

python3 -m grpc_tools.protoc -I./ --python_out=../auto_server --grpc_python_out=../auto_server ./autotimetabler.proto
