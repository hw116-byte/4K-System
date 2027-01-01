// Each note is specific to one native layout revision and footprint.
const labels={"header":"Header shown in 3D","missing":"Footprint only in 3D","bond":"Bond pads only in 3D","dnp":"Footprint only in 3D","simple":"Simplified 3D model"};
const registry={
 "hdmi":{"rev":"38719278ef1a3fa71227b502c76132abc4d66b196c26cbaa9a76448be17bbbc6","items":{"C5":"simple","J500":"simple","SW600":"simple","SW601":"simple"}},
 "frontend":{"rev":"db24d91a759ab788dfae4ba3a4501e0579a3d27a37a72ab3f704c99ac8c5277d","items":{"C4":"dnp","C59":"dnp","C89":"dnp","J1":"simple","J2":"simple","U1":"simple","U2":"simple","U3":"simple","U4":"simple","U7":"simple","U8":"simple","U12":"simple","U13":"simple","U16":"simple","Y1":"simple"}},
 "site-ldo":{"rev":"efaeab1b6b5511280c11c7db62fde5c68651dae2f5e39363d21f7783f8fcc213","items":{"U4":"simple","U5":"simple","U6":"simple","U7":"simple"}},
 "pcb512":{"rev":"652f69e51804af7748bbd58c3cd614d3a43a5247d0f4e528ebe99aac3bac71c1","items":{"U01_BCD1":"bond"}},
 "asic-top":{"rev":"a63c12ab385ab9e5ac672874084ea3506fbfb2fc6d435aa955f91e15db2b534d","items":{"J1":"header","U01_BCD1":"bond","U01_BCD2":"bond"}},
 "asic-bottom":{"rev":"8b9f9aabea3b518f211549b2a2155795978cb0f05595749ee0b8372fb7253b69","items":{"J1":"header","U01_BCD1":"bond","U01_BCD2":"bond"}},
 "frame-fe":{"rev":"e07eb74eb7bda25f6145ad20cc077e4dfcaee3ef616a5973676b7caa308ce92f","items":{"C4":"dnp","C59":"dnp","C89":"dnp","J1":"simple","J2":"simple","U1":"simple","U2":"simple","U3":"simple","U4":"simple","U7":"simple","U8":"simple","U12":"simple","U13":"simple","U16":"simple","Y1":"simple"}},
 "direct-g":{"rev":"d9db1f01d0649196dd799c2348af74ed3c1ef6dbeda343e94275f9968d26b540","items":{"U2":"simple"}},
 "daughter":{"rev":"4afa820885ad1d7d672d24e4ae9546f1fc5cab94d81f190a5fcd0942b3728131","items":{"J1":"missing","J2":"missing","J19":"missing","J3":"dnp","J4":"dnp","J5":"dnp","J6":"dnp","J7":"dnp","J9":"dnp","J10":"dnp","J11":"dnp","J12":"dnp","J13":"dnp","J14":"dnp"}},
 "direct-4k":{"rev":"aabf28a601d9742c4aa45be4b72e0a7604b7301112e1b5a114a0e99bedc11f09","items":{"C42":"dnp","U2":"simple"}},
 "breakout":{"rev":"1929caafc898c70cfa8717f38eee9f9f1a89c82031648c3b5a73702267fe6399","items":{"J5":"simple"}},
 "sim-carrier":{"rev":"0f976eb69637cdb94c0614498a10e1b84192d348c0a24ddc64d4972cd45e9c73","items":{"U2":"simple"}},
 "wireless":{"rev":"d5d18e5a708d42cb95715ed9a60e5137d56f22669832b8288307d3c567aa4c24","items":{"J2":"simple","J3":"simple","SW1":"simple"}},
 "radio-card":{"rev":"bbe16dda25ce78472ce141d1e436755b64bad9b816eede56b145f18ac2ebfaeb","items":{"J1":"missing","U1":"bond","U2":"bond"}},
 "radio-logic":{"rev":"0ee723f48f6d85da6e9aceebeb39a27cd850971aaef3583120e6875cd84f5e7a","items":{"AE1":"missing","FB1":"missing","FB2":"missing","J1":"missing","J2":"missing","J3":"missing","Q1":"missing","U10":"missing","U11":"missing","U12":"missing","Y1":"missing","Y2":"missing"}},
 "site-v4":{"rev":"ec4da3b2232bcde7446f79b8e25b96ed506b356750f1e6969440b0d4025a233c","items":{"U4":"simple","U5":"simple","U6":"simple","U7":"simple"}},
 "frontend27":{"rev":"687a7c29d91362ec0c6b59bc44942e652341d53b5e75fbd90672b0c8917baa48","items":{"C4":"dnp","C59":"dnp","C89":"dnp","J1":"simple","J2":"simple","U1":"simple","U2":"simple","U3":"simple","U4":"simple","U7":"simple","U8":"simple","U12":"simple","U13":"simple","U16":"simple","Y1":"simple"}},
 "asic-top-ref":{"rev":"1a014d47d6faed1506b93716965ce6519eacd939dc8b83fc3422805a3e02f467","items":{"U01_BCD1":"bond","U01_BCD2":"bond","J1":"dnp"}},
 "asic-bottom-ref":{"rev":"5669b914d54979c25e3b42a41b35683992f040f031b018a5fd33c6ca498ef932","items":{"U01_BCD1":"bond","U01_BCD2":"bond","J1":"dnp"}},
 "direct17":{"rev":"7cef6dd8d5d4d2cefb851f7d017600177a4fcd5d2bd2d32310a01ab9570de8f7","items":{"C42":"dnp","U2":"simple"}}
};
export function renderingOf(board,ref){
 const row=registry[board.key];
 if(!row||row.rev!==board.sha256||!Object.hasOwn(row.items,ref))return null;
 const kind=row.items[ref];
 return {kind,label:labels[kind]};
}
