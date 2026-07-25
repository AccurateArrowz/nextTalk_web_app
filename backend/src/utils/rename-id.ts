function renameId(doc: object){
    if (doc === null || Array.isArray(doc)){ return doc}
    if('_id' in doc){ 
        const {_id: id, ...rest} =doc;
        return {id , ...rest}
    }
    return doc;
}