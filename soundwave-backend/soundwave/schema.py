# soundwave/schema.py
import strawberry
from music.schema import Query, Mutation

schema = strawberry.Schema(query=Query, mutation=Mutation)
